"""Preflight fixtures cover success, blockers, and invalid package inputs."""

import hashlib
import io
import json
from pathlib import Path
import runpy
import subprocess
import sys
import tarfile
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[3] / "scripts/harnesses/gemini-cli/release-preflight.py"
RULES = runpy.run_path(str(SCRIPT))
NAME = RULES["EXTENSION_NAME"]
ASSET = RULES["ASSET_NAME"]
VERSION = "0.1.0-preview.1"


class PreflightTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.candidate = Path(temporary.name)
        self.archive = self.candidate / "assets" / ASSET
        self.archive.parent.mkdir()
        self.repository = self.candidate / "repository"
        self.manifest = {
            "name": NAME, "version": VERSION, "description": "CrewBee research preview",
            "contextFileName": "GEMINI.md",
        }

    def package(self, extra=None, tamper=False):
        files = {name: b"fixture" for name in RULES["FIXED_FILES"] - {"crewbee-files.json"}}
        files["LICENSE"] = RULES["LICENSE_FILE"].read_bytes()
        files["gemini-extension.json"] = json.dumps(self.manifest).encode()
        files["crewbee-projection.json"] = json.dumps({
            "adapterVersion": self.manifest["version"], "teamId": "research-team", "members": ["reviewer"],
        }).encode()
        files["agents/reviewer.md"] = b"fixture agent"
        files["crewbee-files.json"] = json.dumps({name: self.hash(data) for name, data in files.items()}).encode()
        if tamper:
            files["GEMINI.md"] = b"unexpected contents"
        with tarfile.open(self.archive, "w:gz") as archive:
            for name, data in files.items():
                info = tarfile.TarInfo(name)
                info.size = len(data)
                archive.addfile(info, io.BytesIO(data))
            if extra:
                archive.addfile(extra, io.BytesIO(b""))
        checksum = self.hash(self.archive.read_bytes())
        Path(str(self.archive) + ".sha256").write_text(f"{checksum}  {ASSET}\n", encoding="ascii")
        for name, data in files.items():
            entry = self.repository / name
            entry.parent.mkdir(parents=True, exist_ok=True)
            entry.write_bytes(data)
        (self.candidate / "source.json").write_text(json.dumps({
            "commit": "a" * 40, "clean": True, "archiveSha256": checksum,
        }), encoding="utf-8")
        (self.candidate / "gallery.json").write_text(json.dumps(RULES["gallery_metadata"](self.manifest)), encoding="utf-8")

    @staticmethod
    def hash(data):
        return hashlib.sha256(data).hexdigest()

    def call(self, *args, status=0):
        output = subprocess.run([sys.executable, str(SCRIPT), *map(str, args)], capture_output=True,
                                text=True, check=False, timeout=10)
        self.assertEqual(output.returncode, status, output.stdout + output.stderr)
        return json.loads(output.stdout)

    def test_package_verification_and_default_blockers(self):
        self.package()
        verified = self.call("verify", self.archive, "--repository", self.repository)
        self.assertEqual(verified["manifest"], self.manifest)
        plan = self.call("plan", self.candidate)
        self.assertEqual(plan["status"], "blocked")
        self.assertEqual(plan["mode"], "local-only")
        self.assertEqual(plan["distribution"]["tag"], "v" + VERSION)
        self.assertEqual({item["code"] for item in plan["blockers"]}, {
            "dedicated-repository", "public-visibility", "gallery-topic",
            "tag-availability", "publisher-permission", "publication-approval",
        })
        self.assertEqual(self.call("plan", self.candidate, "--require-ready", status=3), plan)

    def test_review_attestations_cannot_target_monorepo_or_mismatched_tag(self):
        self.package()
        metadata = self.candidate / "metadata.json"
        fields = {
            "repository": "CrewBeeLab/crewbee", "visibility": "public", "topics": [RULES["TOPIC"]],
            "tag": "v0.2.0", "tagAvailable": True, "writePermissionConfirmed": True, "publicationApproved": True,
        }
        metadata.write_text(json.dumps(fields), encoding="utf-8")
        plan = self.call("plan", self.candidate, "--metadata", metadata)
        self.assertEqual({item["code"] for item in plan["blockers"]}, {"dedicated-repository", "tag-version-mismatch"})
        self.assertIsNone(plan["distribution"]["repository"])
        fields.update(repository="CrewBeeLab/crewbee-research-team", tag="v" + VERSION)
        metadata.write_text(json.dumps(fields), encoding="utf-8")
        plan = self.call("plan", self.candidate, "--metadata", metadata, "--require-ready")
        self.assertEqual(plan["status"], "ready-for-human-review")
        self.assertEqual(plan["blockers"], [])
        self.assertIn("not-run", plan["remoteChecks"])

    def test_rejects_manifest_version_even_if_all_hashes_match(self):
        self.manifest["version"] = "0.1.0"
        self.package()
        self.assertIn("independent", self.call("verify", self.archive, status=2)["error"])

    def test_rejects_external_paths_duplicates_and_links(self):
        link = tarfile.TarInfo("agents/alternate.md")
        link.type = tarfile.SYMTYPE
        link.linkname = "reviewer.md"
        for info, message in [
            (tarfile.TarInfo("../outside.md"), "Unexpected archive entry"),
            (tarfile.TarInfo("README.md"), "Duplicate archive entry"),
            (link, "Non-regular archive entry"),
        ]:
            with self.subTest(info=info.name):
                self.package(extra=info)
                self.assertIn(message, self.call("verify", self.archive, status=2)["error"])

    def test_rejects_modified_payload_and_mismatched_sidecar(self):
        self.package(tamper=True)
        self.assertIn("File checksum mismatch", self.call("verify", self.archive, status=2)["error"])
        Path(str(self.archive) + ".sha256").write_text("0" * 64 + "  " + ASSET, encoding="ascii")
        self.assertIn("Archive checksum", self.call("verify", self.archive, status=2)["error"])

    def test_rejects_distribution_change_and_invalid_attestations(self):
        self.package()
        (self.repository / "README.md").write_bytes(b"incorrect")
        self.assertIn("Distribution content differs", self.call("plan", self.candidate, status=2)["error"])
        metadata = self.candidate / "metadata.json"
        metadata.write_text('{"publicationApproved":"false"}', encoding="utf-8")
        self.assertIn("must be a boolean", self.call("plan", self.candidate, "--metadata", metadata, status=2)["error"])


if __name__ == "__main__":
    unittest.main()
