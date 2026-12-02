"""Validate CrewBee's Gemini distribution archive without extracting or executing it."""

import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import stat
import tarfile


EXTENSION_NAME = "crewbee-research-team"
TOPIC = "gemini-cli-extension"
ASSET_NAME = f"{EXTENSION_NAME}.tar.gz"
LICENSE_FILE = Path(__file__).resolve().parents[3] / "LICENSE"
VERSION = re.compile(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)-preview\.(?:0|[1-9][0-9]*)")
SLUG = re.compile(r"[a-z][a-z0-9-]{0,79}")
HEX = re.compile(r"[a-f0-9]{64}")
LIMIT = 1024 * 1024
MAX_ARCHIVE = 4 * LIMIT
FIXED_FILES = {
    "GEMINI.md", "LICENSE", "README.md", "gemini-extension.json",
    "crewbee-files.json", "crewbee-boundary.json", "crewbee-projection.json",
    "hooks/boundary.cjs", "hooks/hooks.json", "policies/crewbee.toml",
    "commands/crewbee/research-team.toml",
}
METADATA_KEYS = {
    "repository", "visibility", "topics", "tag", "tagAvailable",
    "writePermissionConfirmed", "publicationApproved",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def json_object(content, label):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"{label}: duplicate JSON key {key}")
            result[key] = value
        return result

    result = json.loads(content.decode("utf-8"), object_pairs_hook=unique)
    require(isinstance(result, dict), f"{label}: expected a JSON object")
    return result


def file_bytes(path, size_limit=LIMIT):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and not getattr(info, "st_reparse_tag", 0), f"Not a regular file: {path.name}")
    require(info.st_size <= size_limit, f"File exceeds size limit: {path.name}")
    return path.read_bytes()


def digest(content):
    return hashlib.sha256(content).hexdigest()


def valid_path(name):
    return name in FIXED_FILES or re.fullmatch(r"agents/[a-z][a-z0-9-]{0,79}\.md", name) is not None


def inspect_archive(archive, repository=None):
    archive_bytes = file_bytes(archive, MAX_ARCHIVE)
    expected = digest(archive_bytes)
    checksum = file_bytes(Path(str(archive) + ".sha256"), 512).decode("ascii").split()
    require(checksum == [expected, archive.name], "Archive checksum or recorded filename mismatch")
    files = {}
    expanded_size = 0
    with tarfile.open(fileobj=io.BytesIO(archive_bytes), mode="r|gz") as stream:
        for entry in stream:
            name = entry.name
            require(entry.type in (tarfile.REGTYPE, tarfile.AREGTYPE), f"Non-regular archive entry: {name}")
            require(valid_path(name), f"Unexpected archive entry: {name}")
            require(name not in files, f"Duplicate archive entry: {name}")
            require(0 <= entry.size <= LIMIT, f"Archive entry exceeds size limit: {name}")
            expanded_size += entry.size
            require(expanded_size <= MAX_ARCHIVE and len(files) < 64, "Archive exceeds preview size or entry limit")
            with stream.extractfile(entry) as file:
                files[name] = file.read()
    required = FIXED_FILES - set(files)
    require(not required, f"Missing archive entries: {', '.join(sorted(required))}")
    hashes = json_object(files["crewbee-files.json"], "crewbee-files.json")
    require(set(files) == set(hashes) | {"crewbee-files.json"} and "crewbee-files.json" not in hashes,
            "Archive inventory differs from crewbee-files.json")
    for name, recorded in hashes.items():
        require(isinstance(recorded, str) and HEX.fullmatch(recorded) and digest(files[name]) == recorded,
                f"File checksum mismatch: {name}")

    manifest = json_object(files["gemini-extension.json"], "gemini-extension.json")
    require(set(manifest) == {"name", "version", "description", "contextFileName"}, "Unexpected manifest fields")
    require(manifest["name"] == EXTENSION_NAME, "Unexpected extension name")
    version = manifest["version"]
    require(isinstance(version, str) and VERSION.fullmatch(version), "Expected independent X.Y.Z-preview.N version")
    require(manifest["contextFileName"] == "GEMINI.md", "Expected GEMINI.md context file")
    description = manifest["description"]
    require(isinstance(description, str) and 0 < len(description.strip()) <= 200 and "\n" not in description
            and "\r" not in description, "Expected a single-line manifest description")
    require(files["LICENSE"].replace(b"\r\n", b"\n") == file_bytes(LICENSE_FILE).replace(b"\r\n", b"\n"),
            "Packaged license differs from the CrewBee MIT license")
    projection = json_object(files["crewbee-projection.json"], "crewbee-projection.json")
    roles = projection.get("members")
    require(projection.get("adapterVersion") == version and projection.get("teamId") == "research-team",
            "Projection version or Team does not match manifest")
    require(isinstance(roles, list) and roles and all(isinstance(role, str) and SLUG.fullmatch(role)
            for role in roles) and len(set(roles)) == len(roles), "Invalid projected Agent inventory")
    require(set(files) == FIXED_FILES | {f"agents/{role}.md" for role in roles},
            "Archive entries do not match projected Agent inventory")

    if repository:
        verify_repository(repository, files)
    return {
        "archive": archive.name, "sha256": expected, "fileCount": len(files),
        "manifest": manifest, "members": roles,
    }


def verify_repository(root, expected):
    actual = set()

    def walk(directory, prefix=""):
        info = directory.lstat()
        require(stat.S_ISDIR(info.st_mode) and not getattr(info, "st_reparse_tag", 0),
                f"Not a regular distribution directory: {directory.name}")
        for item in directory.iterdir():
            name = prefix + item.name
            if name in {"agents", "commands", "commands/crewbee", "hooks", "policies"}:
                walk(item, name + "/")
            else:
                require(name in expected, f"Unexpected distribution file: {name}")
                require(file_bytes(item) == expected[name], f"Distribution content differs from archive: {name}")
                actual.add(name)

    walk(root)
    require(actual == set(expected), "Distribution file inventory differs from archive")


def read_metadata(filename):
    if not filename:
        return {}
    result = json_object(file_bytes(filename), "release metadata")
    require(not (set(result) - METADATA_KEYS), "Unknown release metadata fields")
    for key in ("repository", "visibility", "tag"):
        if key in result:
            require(isinstance(result[key], str), f"Metadata {key} must be a string")
    for key in ("tagAvailable", "writePermissionConfirmed", "publicationApproved"):
        if key in result:
            require(type(result[key]) is bool, f"Metadata {key} must be a boolean")
    if "topics" in result:
        require(isinstance(result["topics"], list) and all(isinstance(topic, str) for topic in result["topics"]),
                "Metadata topics must be an array of strings")
    return result


def plan_candidate(candidate, metadata, package=None):
    if package is None:
        package = inspect_archive(candidate / "assets" / ASSET_NAME, candidate / "repository")
    source = json_object(file_bytes(candidate / "source.json"), "source.json")
    require(set(source) == {"commit", "clean", "archiveSha256"} and isinstance(source["commit"], str)
            and re.fullmatch(r"[a-f0-9]{40}", source["commit"]) and type(source["clean"]) is bool,
            "Invalid source provenance record")
    require(source["archiveSha256"] == package["sha256"], "Source provenance does not match archive checksum")
    gallery = json_object(file_bytes(candidate / "gallery.json"), "gallery.json")
    require(gallery == gallery_metadata(package["manifest"]), "Gallery metadata does not match the verified manifest")
    tag = "v" + package["manifest"]["version"]
    repository = metadata.get("repository")
    blockers = []

    def check(condition, code, action):
        if not condition:
            blockers.append({"code": code, "action": action})

    valid_repository = isinstance(repository, str) and re.fullmatch(r"CrewBeeLab/[A-Za-z0-9_-]{1,80}", repository)
    valid_repository = bool(valid_repository and repository.lower() != "crewbeelab/crewbee")
    check(source["clean"], "source-not-clean", "Rebuild from a clean, reviewed CrewBee commit.")
    check(valid_repository, "dedicated-repository", "Confirm a dedicated CrewBeeLab GitHub repository, separate from CrewBeeLab/CrewBee.")
    check(metadata.get("visibility") == "public", "public-visibility", "Confirm the distribution repository is public.")
    check(TOPIC in metadata.get("topics", []), "gallery-topic", f"Confirm {TOPIC} is present on the distribution repository.")
    check(metadata.get("tag", tag) == tag, "tag-version-mismatch", f"Use {tag} only in the dedicated distribution repository.")
    check(metadata.get("tagAvailable") is True, "tag-availability", "Check that the proposed tag and release are unused in the target repository.")
    check(metadata.get("writePermissionConfirmed") is True, "publisher-permission", "Confirm an authorized maintainer can publish in the target repository.")
    check(metadata.get("publicationApproved") is True, "publication-approval", "Obtain explicit approval for external release and Gallery discovery.")

    return {
        "status": "blocked" if blockers else "ready-for-human-review",
        "mode": "local-only",
        "remoteChecks": "not-run; supplied metadata are maintainer attestations",
        "source": source,
        "package": package,
        "distribution": {
            "repository": repository if valid_repository else None,
            "tag": tag, "prerelease": True, "topic": TOPIC,
            "asset": "assets/" + ASSET_NAME,
            "checksum": "assets/" + ASSET_NAME + ".sha256",
            "repositoryRoot": "repository/",
        },
        "blockers": blockers,
        "pendingVerification": [
            "remote-release-install-and-gallery-discovery",
            "native-runtime-hooks-policy-model-collaboration-and-gui",
        ],
    }


def gallery_metadata(manifest):
    return {
        "channel": "github-release",
        "gallery": "https://geminicli.com/extensions/",
        "topic": TOPIC,
        "manifestPath": "gemini-extension.json",
        "extension": manifest,
        "license": "MIT",
    }


def write_new(path, text):
    with path.open("x", encoding="utf-8", newline="\n") as target:
        target.write(text)


def prepare_materials(candidate, metadata):
    package = inspect_archive(candidate / "assets" / ASSET_NAME, candidate / "repository")
    manifest = package["manifest"]
    write_new(candidate / "gallery.json", json.dumps(gallery_metadata(manifest), indent=2) + "\n")
    result = plan_candidate(candidate, metadata, package)
    write_new(candidate / "RELEASE-NOTES.md", (
        f"# {manifest['name']} {result['distribution']['tag']}\n\n"
        f"Source: CrewBee commit `{result['source']['commit']}`.\n\n"
        "This preview projects the read-only CrewBee research Team, with an Owner and three native local roles. "
        "The archive includes its installation, customization, and uninstall guide.\n\n"
        "Verify the asset SHA-256 before unpacking. Install the extracted Extension root with Gemini CLI. "
        "For a published release, use the dedicated repository URL and the release tag.\n\n"
        f"Asset: `{ASSET_NAME}`\n\nSHA-256: `{package['sha256']}`\n\n"
        "Earlier isolated Windows testing covered install, discovery, and uninstall on Gemini CLI 0.71.1. "
        "Remote installation, runtime Hook and Policy decisions, model collaboration, and GUI remain pending.\n\n"
        "Feedback: [CrewBee issue #33](https://github.com/CrewBeeLab/CrewBee/issues/33).\n"
    ))
    write_new(candidate / "release-plan.json", json.dumps(result, indent=2) + "\n")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    operations = parser.add_subparsers(dest="command", required=True)
    verify = operations.add_parser("verify")
    verify.add_argument("archive", type=Path)
    verify.add_argument("--repository", type=Path)
    plan = operations.add_parser("plan")
    plan.add_argument("candidate", type=Path)
    plan.add_argument("--metadata", type=Path)
    plan.add_argument("--require-ready", action="store_true")
    prepare = operations.add_parser("prepare-materials")
    prepare.add_argument("candidate", type=Path)
    prepare.add_argument("--metadata", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "verify":
            print(json.dumps({"status": "verified", **inspect_archive(args.archive, args.repository)}, indent=2))
            return 0
        metadata = read_metadata(args.metadata)
        if args.command == "prepare-materials":
            print(json.dumps(prepare_materials(args.candidate, metadata), indent=2))
            return 0
        result = plan_candidate(args.candidate, metadata)
        print(json.dumps(result, indent=2))
        return 3 if args.require_ready and result["status"] == "blocked" else 0
    except (OSError, UnicodeError, ValueError, tarfile.TarError, EOFError) as error:
        print(json.dumps({"status": "invalid", "error": str(error)}, indent=2))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
