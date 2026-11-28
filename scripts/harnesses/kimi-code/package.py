"""Create-only deterministic plugin ZIP. No install, network or remote publication."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import tempfile
import zipfile


def is_link(path: Path):
    # Windows directory junctions are reparse points, not pathlib symlinks.
    return path.is_symlink() or bool(getattr(path.lstat(), "st_file_attributes", 0) & getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0))


def package(source: Path, destination: Path):
    manifest_path = source / "crewbee.projection.json"
    if is_link(source) or is_link(manifest_path):
        raise ValueError("Symlinks are not allowed in plugin bundles")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    hashes = manifest["fileSha256"]
    agent_ids = [agent["id"] for agent in manifest["agents"]]
    if (manifest["schemaVersion"] != 1 or not agent_ids
            or not isinstance(manifest["teamId"], str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", manifest["teamId"])
            or not isinstance(manifest["adapterVersion"], str) or not manifest["adapterVersion"]
            or any(not isinstance(name, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name) for name in agent_ids)
            or len(set(agent_ids)) != len(agent_ids) or manifest["leader"] not in agent_ids):
        raise ValueError("Invalid bundle identity")
    allowed = {"kimi.plugin.json", "README.md", "commands/start.md", *(f"agents/{name}.md" for name in agent_ids)}
    if set(hashes) != allowed:
        raise ValueError("Invalid bundle inventory: only declared profiles and adapter entry files are allowed")
    names = sorted([*hashes, "crewbee.projection.json"])
    actual = set()
    for file in source.rglob("*"):
        if is_link(file):
            raise ValueError("Symlinks are not allowed in plugin bundles")
        if file.is_file():
            actual.add(file.relative_to(source).as_posix())
    if actual != set(names):
        raise ValueError("Bundle has missing or unexpected files")
    contents = {}
    for name in names:
        if name.startswith("/") or "\\" in name or any(p in ("", ".", "..") or ":" in p for p in name.split("/")):
            raise ValueError("Unsafe bundle path")
        content = (source / name).read_bytes()
        if name in hashes and hashlib.sha256(content).hexdigest() != hashes[name]:
            raise ValueError(f"Modified generated file: {name}")
        contents[name] = content
    plugin = json.loads(contents["kimi.plugin.json"])
    if (set(plugin) != {"name", "version", "description", "agents", "commands"}
            or plugin["name"] != f'crewbee-{manifest["teamId"]}'
            or plugin["version"] != manifest["adapterVersion"]
            or not isinstance(plugin["description"], str)
            or plugin["agents"] != "./agents/" or plugin["commands"] != "./commands/"):
        raise ValueError("Invalid native plugin entry declaration")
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
                entry.compress_type = zipfile.ZIP_DEFLATED
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, content)
        with zipfile.ZipFile(staged_zip) as archive:
            if archive.testzip() is not None or archive.namelist() != names:
                raise ValueError("ZIP verification failed")
        digest = hashlib.sha256(staged_zip.read_bytes()).hexdigest()
        staged_receipt.write_text(f"{digest}  {destination.name}\n", encoding="utf-8", newline="\n")
        os.link(staged_receipt, receipt_path)
        try:
            os.link(staged_zip, destination)
        except BaseException:
            # Remove only our own receipt, never a pre-existing or replaced file.
            if receipt_path.exists() and receipt_path.samefile(staged_receipt):
                receipt_path.unlink()
            raise
    print(json.dumps({"zip": str(destination), "sha256": digest, "files": len(names)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    package(args.source, args.destination)
