"""Create-only deterministic plugin ZIP. No install, network or remote publication."""
import argparse
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
import re
import stat
import tempfile
import zipfile


PROJECTION = "crewbee.projection.json"
NATIVE_MANIFEST = "kimi.plugin.json"
TEAM_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*", re.ASCII)
PREVIEW_VERSION = re.compile(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)-preview\.[1-9][0-9]*", re.ASCII)
SAMPLE_ID = "crewbee-audit-team"
SAMPLE_AGENTS = {"audit-leader", "audit-explorer", "audit-executor", "audit-reviewer"}
MAX_SAMPLE_BYTES = 16 * 1024 * 1024
ROOT = Path(__file__).resolve().parents[3]


def is_link(path: Path):
    # Windows directory junctions are reparse points, not pathlib symlinks.
    return path.is_symlink() or bool(getattr(path.lstat(), "st_file_attributes", 0) & getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0))


def digest(content: bytes):
    return hashlib.sha256(content).hexdigest()


def object_from_json(content: bytes):
    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"Duplicate JSON field: {key}")
            result[key] = value
        return result

    result = json.loads(content, object_pairs_hook=unique_keys)
    if not isinstance(result, dict):
        raise ValueError("Expected a JSON object")
    return result


def bundle_inventory(manifest):
    hashes = manifest["fileSha256"]
    agent_ids = [agent["id"] for agent in manifest["agents"]]
    if (type(manifest["schemaVersion"]) is not int or manifest["schemaVersion"] != 1 or not agent_ids
            or not isinstance(manifest["teamId"], str) or not TEAM_ID.fullmatch(manifest["teamId"])
            or not isinstance(manifest["adapterVersion"], str) or not manifest["adapterVersion"]
            or any(not isinstance(name, str) or not TEAM_ID.fullmatch(name) for name in agent_ids)
            or len(set(agent_ids)) != len(agent_ids) or manifest["leader"] not in agent_ids):
        raise ValueError("Invalid bundle identity")
    allowed = {NATIVE_MANIFEST, "README.md", "commands/start.md", *(f"agents/{name}.md" for name in agent_ids)}
    if not isinstance(hashes, dict):
        raise ValueError("Expected a file hash map")
    if "LICENSE" in hashes:
        allowed.add("LICENSE")
    if (set(hashes) != allowed
            or any(not isinstance(value, str) or not re.fullmatch(r"[a-f0-9]{64}", value) for value in hashes.values())):
        raise ValueError("Invalid bundle inventory: only declared profiles and adapter entry files are allowed")
    return sorted([*hashes, PROJECTION])


def verify_contents(contents, manifest, *, release_sample=False):
    for name, expected in manifest["fileSha256"].items():
        if digest(contents[name]) != expected:
            raise ValueError(f"Modified generated file: {name}")
    plugin = object_from_json(contents[NATIVE_MANIFEST])
    base_fields = {"name", "version", "description", "agents", "commands"}
    licensed = "LICENSE" in contents
    if licensed:
        base_fields.update({"license", "author", "homepage", "interface"})
    if (set(plugin) != base_fields
            or plugin["name"] != f'crewbee-{manifest["teamId"]}'
            or plugin["version"] != manifest["adapterVersion"]
            or not isinstance(plugin["description"], str) or not plugin["description"].strip()
            or plugin["agents"] != "./agents/" or plugin["commands"] != "./commands/"):
        raise ValueError("Invalid native plugin entry declaration")
    if licensed:
        author, interface = plugin["author"], plugin["interface"]
        display_fields = {"displayName", "shortDescription", "longDescription", "developerName", "websiteURL"}
        if (plugin["license"] != "MIT" or contents["LICENSE"] != (ROOT / "LICENSE").read_bytes().replace(b"\r\n", b"\n")
                or not isinstance(author, dict) or set(author) != {"name"}
                or not isinstance(author["name"], str) or not author["name"].strip()
                or not isinstance(interface, dict) or set(interface) != display_fields
                or any(not isinstance(value, str) or not value.strip() for value in interface.values())
                or any(not isinstance(value, str) or not re.fullmatch(r"https://[^/\s]+(?:/[^\s]*)?", value)
                       for value in [plugin["homepage"], interface["websiteURL"]])):
            raise ValueError("Invalid sample license or display metadata")
    if release_sample and (not licensed or plugin["name"] != SAMPLE_ID
            or {agent["id"] for agent in manifest["agents"]} != SAMPLE_AGENTS
            or manifest["leader"] != "audit-leader" or not PREVIEW_VERSION.fullmatch(plugin["version"])
            or not isinstance(manifest.get("hostBaseline"), str)
            or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", manifest["hostBaseline"])):
        raise ValueError("Expected the licensed CrewBee Audit Team with its four roles and a preview version")
    return plugin


def verify_archive(archive_path: Path, *, receipt: Path | None = None, release_sample=False):
    if is_link(archive_path) or not archive_path.is_file():
        raise ValueError("Expected a regular ZIP")
    with archive_path.open("rb") as source:
        archive_bytes = source.read(MAX_SAMPLE_BYTES + 1) if release_sample else source.read()
    if release_sample and len(archive_bytes) > MAX_SAMPLE_BYTES:
        raise ValueError("ZIP exceeds the sample size limit")
    sha256 = digest(archive_bytes)
    if receipt is not None:
        if is_link(receipt) or not receipt.is_file() or receipt.stat().st_size > 512:
            raise ValueError("Expected a regular ZIP checksum file")
        if receipt.read_text(encoding="utf-8").split() != [sha256, archive_path.name]:
            raise ValueError("ZIP checksum or filename does not match")
    with zipfile.ZipFile(BytesIO(archive_bytes)) as archive:
        entries = archive.infolist()
        names = [entry.filename for entry in entries]
        if (PROJECTION not in names or len(names) != len(set(names))
                or any(entry.orig_filename != entry.filename or stat.S_IFMT(entry.external_attr >> 16) != stat.S_IFREG for entry in entries)
                or (release_sample and sum(entry.file_size for entry in entries) > MAX_SAMPLE_BYTES)):
            raise ValueError("Unexpected ZIP entry types, duplicate names, missing projection, or sample size")
        manifest = object_from_json(archive.read(PROJECTION))
        if sorted(names) != bundle_inventory(manifest):
            raise ValueError("ZIP inventory differs from the adapter whitelist")
        # Reading every whitelisted entry checks the CRC as well as the content digest below.
        contents = {name: archive.read(name) for name in names}
    plugin = verify_contents(contents, manifest, release_sample=release_sample)
    return {"sha256": sha256, "plugin": plugin, "projection": manifest, "files": sorted(names)}


def package(source: Path, destination: Path):
    manifest_path = source / PROJECTION
    if is_link(source) or is_link(manifest_path) or not manifest_path.is_file():
        raise ValueError("Symlinks are not allowed in plugin bundles and a regular projection is required")
    projection_bytes = manifest_path.read_bytes()
    manifest = object_from_json(projection_bytes)
    names = bundle_inventory(manifest)
    actual = set()
    for file in source.rglob("*"):
        if is_link(file):
            raise ValueError("Symlinks are not allowed in plugin bundles")
        if file.is_file():
            actual.add(file.relative_to(source).as_posix())
    if actual != set(names):
        raise ValueError("Bundle has missing or unexpected files")
    contents = {name: projection_bytes if name == PROJECTION else (source / name).read_bytes() for name in names}
    verify_contents(contents, manifest)
    receipt_path = Path(str(destination) + ".sha256")
    # Build and verify privately; expose the ZIP last. Hard links provide create-only
    # publication on Windows and POSIX, including a destination created concurrently.
    # Unsupported filesystems fail closed; no overwrite/rename fallback is used.
    with tempfile.TemporaryDirectory(prefix=".crewbee-kimi-", dir=destination.parent) as stage:
        staged_zip = Path(stage) / "bundle.zip"
        staged_receipt = Path(stage) / "bundle.sha256"
        with zipfile.ZipFile(staged_zip, "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for name, content in contents.items():
                entry = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                entry.create_system = 3
                entry.compress_type = zipfile.ZIP_DEFLATED
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, content)
        sha256 = verify_archive(staged_zip)["sha256"]
        staged_receipt.write_text(f"{sha256}  {destination.name}\n", encoding="utf-8", newline="\n")
        os.link(staged_receipt, receipt_path)
        try:
            os.link(staged_zip, destination)
        except BaseException:
            # Remove only our own receipt, never a pre-existing or replaced file.
            if receipt_path.exists() and receipt_path.samefile(staged_receipt):
                receipt_path.unlink()
            raise
    print(json.dumps({"zip": str(destination), "sha256": sha256, "files": len(names)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    package(args.source, args.destination)
