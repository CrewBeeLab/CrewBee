"""Validate a local Kimi Code preview candidate and prepare a plan for manual review."""
import argparse
import json
from os.path import lexists
from pathlib import Path
import re
import sys
import zipfile
import zlib

sys.dont_write_bytecode = True
from package import SAMPLE_ID, is_link, object_from_json, verify_archive


REPOSITORY = "CrewBeeLab/CrewBee"
TAG_PREFIX = "crewbee-kimi-code-v"
WORK_REVIEW = "https://www.kimi.com/en/help/plugins-and-skills/publish"
CODE_PLUGINS = "https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins"
VERIFICATION_CHECKS = ["isolated-typecheck", "node-tests", "cli-list", "cli-export", "content-hashes", "zip-readback"]


def blocker(code, action):
    return {"code": code, "action": action}


def build_plan(archive_path, requested_tag):
    technical = []
    pending = []
    plan = {
        "schemaVersion": 1,
        "status": "blocked",
        "localValidation": "blocked",
        "repository": REPOSITORY,
        "remoteWrites": False,
        "release": None,
        "source": None,
    }
    checksum = archive_path.with_suffix(archive_path.suffix + ".sha256")
    if not checksum.exists():
        technical.append(blocker("missing_checksum", "Use the SHA-256 receipt generated alongside the candidate ZIP."))
    try:
        bundle = verify_archive(archive_path, receipt=checksum if checksum.exists() else None, release_sample=True)
    except FileNotFoundError:
        technical.append(blocker("missing_archive", "Provide the prepared Kimi Code ZIP."))
    except (OSError, ValueError, KeyError, TypeError, RuntimeError, zipfile.BadZipFile, zlib.error) as error:
        technical.append(blocker("invalid_archive", str(error)))
    else:
        plugin = bundle["plugin"]
        expected_tag = TAG_PREFIX + plugin["version"]
        expected_name = f'{SAMPLE_ID}-{plugin["version"]}.zip'
        if archive_path.name != expected_name:
            technical.append(blocker("invalid_archive_name", f"Expected {expected_name}."))
        if requested_tag is not None and requested_tag != expected_tag:
            technical.append(blocker("invalid_tag", f"Use the dedicated preview tag {expected_tag}."))
        plan["release"] = {
            "pluginId": plugin["name"],
            "version": plugin["version"],
            "hostBaseline": bundle["projection"].get("hostBaseline"),
            "tag": expected_tag,
            "prerelease": True,
            "latest": False,
            "assets": [archive_path.name, checksum.name],
            "sha256": bundle["sha256"],
            "files": bundle["files"],
        }
        receipt_path = archive_path.with_name("verification.json")
        try:
            if is_link(receipt_path) or not receipt_path.is_file() or receipt_path.stat().st_size > 4096:
                raise ValueError("Expected a bounded regular verification receipt")
            verification = object_from_json(receipt_path.read_bytes())
            commit = verification["sourceCommit"]
            if (type(verification["schemaVersion"]) is not int or verification["schemaVersion"] != 1
                    or verification["archiveSha256"] != bundle["sha256"]
                    or verification["checks"] != VERIFICATION_CHECKS or verification["nativeHostRun"] is not False
                    or not isinstance(commit, str) or not re.fullmatch(r"[0-9a-f]{40}", commit)
                    or type(verification["sourceClean"]) is not bool):
                raise ValueError("Source verification receipt does not match this candidate")
            plan["source"] = {"commit": commit, "clean": verification["sourceClean"], "receipt": receipt_path.name}
            if not verification["sourceClean"]:
                pending.append(blocker("dirty_source", "Rebuild from a clean checkout of the approved commit before publishing."))
        except FileNotFoundError:
            technical.append(blocker("missing_verification_receipt", "Keep verification.json with the ZIP and its checksum."))
        except (OSError, ValueError, KeyError, TypeError):
            technical.append(blocker("invalid_verification_receipt", "Rebuild the candidate and use the matching verification.json."))
    plan["localValidation"] = "blocked" if technical else "passed"
    plan["githubRelease"] = {
        "status": "blocked",
        "blockers": technical + pending + [
            blocker("maintainer_authorization", "Obtain approval from a maintainer with repository release permissions."),
            blocker("remote_tag_and_release_unchecked", "Confirm the planned tag and release are unused and select the approved source commit."),
            blocker("remote_install_unverified", "Verify the direct HTTPS asset with the published digest and an isolated Kimi Code CLI before announcement."),
        ],
    }
    plan["officialMarketplace"] = {
        "status": "blocked",
        "blockers": [
            blocker("kimi_code_submission_route_unconfirmed", "Confirm with Kimi whether this plugin can be listed in Kimi Code Official or Curated."),
            blocker("review_identity_and_authorization", "An authorized maintainer must use their Kimi Work account and provide a contact email if that route is accepted."),
            blocker("review_and_native_evidence_pending", "Record the client-specific review result and any required native test evidence. Model-driven review and Desktop acceptance are pending."),
        ],
        "references": {"kimiWorkPersonalPluginReview": WORK_REVIEW, "kimiCodeMarketplace": CODE_PLUGINS},
    }
    return plan


def write_review_materials(directory, plan):
    release = plan["release"]
    title = f'CrewBee Audit Team for Kimi Code CLI {release["version"]}'
    notes = f"""# {title}

Source commit `{plan["source"]["commit"]}`

Install the verified ZIP with `/plugins install <absolute-extracted-directory>`.
Open a new session from the target workspace with `kimi --agent audit-leader`.
Before upgrading, keep the prior export and check for local changes with
`preflight-reinstall`. Remove the registration with `/plugins remove {SAMPLE_ID}`.

The example has four roles and a start command. Kimi controls approvals. The
Executor requests write, edit, and shell tools. The package declares no MCP
servers or hooks. The ZIP includes the repository MIT license.

Windows Kimi Code CLI {release["hostBaseline"]} previously verified local
installation and role binding. The current archive is independently checked in
packaging CI. Remote asset installation, Desktop, and model-driven collaboration
still need native verification.

SHA-256 `{release["sha256"]}`

[Installation and customization](https://github.com/{REPOSITORY}/blob/{plan["source"]["commit"]}/integrations/kimi-code/README.md)
· [Feedback](https://github.com/{REPOSITORY}/issues/26)

## Marketplace review

Kimi Work offers a [personal plugin review form]({WORK_REVIEW}). The relationship
to the [Kimi Code Official and Curated catalogs]({CODE_PLUGINS}) is unconfirmed.
Confirm the target client and external ZIP eligibility with Kimi before
applying. Supply a maintainer contact, the immutable source and ZIP links,
and the install/update/remove evidence if the route is confirmed.
"""
    notes_path = directory / "release-notes.md"
    plan_path = directory / "release-plan.json"
    if any(lexists(path) for path in [notes_path, plan_path]):
        raise FileExistsError("Review files already exist")
    with notes_path.open("x", encoding="utf-8", newline="\n") as output:
        output.write(notes)
    with plan_path.open("x", encoding="utf-8", newline="\n") as output:
        output.write(json.dumps(plan, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    parser.add_argument("--tag", help="Check a proposed tag against the plugin version")
    parser.add_argument("--write-review-materials", action="store_true", help="Create review files beside the ZIP")
    args = parser.parse_args()
    plan = build_plan(args.archive, args.tag)
    try:
        if args.write_review_materials and plan["localValidation"] == "passed":
            write_review_materials(args.archive.parent, plan)
    except OSError:
        plan["localValidation"] = "blocked"
        plan["githubRelease"]["blockers"].insert(0, blocker(
            "review_output_unavailable", "Use a fresh candidate directory to create review files."
        ))
    print(json.dumps(plan, indent=2))
    sys.exit(0 if plan["localValidation"] == "passed" else 1)
