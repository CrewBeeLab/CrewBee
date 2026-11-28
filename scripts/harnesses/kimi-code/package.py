"""Create-only deterministic plugin ZIP. No install, network, deletion or publication."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile


def package(source: Path, destination: Path):
    manifest_path = source / "crewbee.projection.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    hashes = manifest["fileSha256"]
    names = sorted([*hashes, "crewbee.projection.json"])
    actual = set()
    for file in source.rglob("*"):
        if file.is_symlink():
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
    with zipfile.ZipFile(destination, "x", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in contents.items():
            entry = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, content)
    with zipfile.ZipFile(destination) as archive:
        if archive.testzip() is not None or archive.namelist() != names:
            raise ValueError("ZIP verification failed")
        if json.loads(archive.read("kimi.plugin.json"))["agents"] != "./agents/":
            raise ValueError("Missing native Agent discovery declaration")
    digest = hashlib.sha256(destination.read_bytes()).hexdigest()
    with Path(str(destination) + ".sha256").open("x", encoding="utf-8", newline="\n") as receipt:
        receipt.write(f"{digest}  {destination.name}\n")
    print(json.dumps({"zip": str(destination), "sha256": digest, "files": len(names)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    package(args.source, args.destination)
