"""Pack and inspect WorkBuddy archives without extracting their contents."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
import zipfile

MAX_FILES = 1024
MAX_BYTES = 32 * 1024 * 1024
ID = r"[a-z]+(?:-[a-z]+)*"
ROOT = r"[A-Za-z0-9][A-Za-z0-9._-]*"


def json_object(data):
    def unique_pairs(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("Duplicate JSON key: " + key)
            result[key] = value
        return result
    result = json.loads(data, object_pairs_hook=unique_pairs)
    if not isinstance(result, dict):
        raise ValueError("Expected a JSON object")
    return result


def allowlist(read, kind):
    if kind == "project":
        manifest = json_object(read("crewbee-project.json"))
        command = manifest["command"]
        if manifest["kind"] != "workbuddy-project-preview" or not re.fullmatch(ID, command):
            raise ValueError("Invalid project preview manifest")
        expected = {
            "crewbee-project.json", "README.md",
            f".codebuddy/commands/{command}.md", f".codebuddy/rules/{command}.md",
        }
        if manifest.get("license") is not None:
            expected.add("LICENSE")
        for agent_id in manifest["agentIds"].values():
            if not re.fullmatch(ID, agent_id) or not agent_id.startswith(command + "-"):
                raise ValueError("Invalid project Agent id")
            expected.add(f".codebuddy/agents/{agent_id}.md")
        return expected
    manifest = json_object(read(".codebuddy-plugin/plugin.json"))
    expected = {".codebuddy-plugin/plugin.json", "settings.json", "crewbee-projection.json", "README.md"}
    if manifest.get("license") is not None:
        expected.add("LICENSE")
    for name in manifest["agents"]:
        if not re.fullmatch(r"\./agents/[a-z0-9]+(?:-[a-z0-9]+)*\.md", name):
            raise ValueError("Invalid native agent path")
        expected.add(name[2:])
    for name in [manifest["avatar"], *(member["avatar"] for member in manifest["members"])]:
        if not re.fullmatch(r"avatars/[a-z0-9]+(?:-[a-z0-9]+)*\.png", name):
            raise ValueError("Invalid native avatar path")
        expected.add(name)
    return expected


def snapshot(names, read, kind):
    expected = allowlist(read, kind)
    if set(names) != expected | {"checksums.json"}:
        raise ValueError("Native package allowlist mismatch")
    sums = json_object(read("checksums.json"))
    if set(sums) != expected:
        raise ValueError("Native package checksum inventory mismatch")
    payloads = {name: read(name) for name in names}
    for name, digest in sums.items():
        if hashlib.sha256(payloads[name]).hexdigest() != digest:
            raise ValueError("Checksum mismatch: " + name)
    return payloads


def linked(item):
    info = item.lstat()
    return stat.S_ISLNK(info.st_mode) or bool(getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def read_archive(raw, kind):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        entries = archive.infolist()
        if not entries or len(entries) > MAX_FILES or sum(entry.file_size for entry in entries) > MAX_BYTES:
            raise ValueError("ZIP entry count or size out of bounds")
        root = None
        names = {}
        for entry in entries:
            sections = entry.orig_filename.split("/")
            mode = stat.S_IFMT(entry.external_attr >> 16)
            if (len(sections) < 2 or not re.fullmatch(ROOT, sections[0])
                    or any(not section or section in (".", "..") or not re.fullmatch(r"[A-Za-z0-9._-]+", section) for section in sections)
                    or mode not in (0, stat.S_IFREG) or entry.is_dir() or (entry.flag_bits & 1)
                    or entry.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)):
                raise ValueError("Unsafe ZIP entry: " + repr(entry.orig_filename))
            root = root or sections[0]
            name = "/".join(sections[1:])
            if sections[0] != root or name in names:
                raise ValueError("Duplicate ZIP entry or multiple roots")
            names[name] = entry
        # ZipFile.read checks CRC while reading the allowlisted entries.
        return root, snapshot(names, lambda name: archive.read(names[name]), kind)


def pack(root, target, kind):
    if linked(root) or not root.is_dir() or not re.fullmatch(ROOT, root.name):
        raise ValueError("Unsafe archive root")
    files = {}
    total = 0

    def collect(directory):
        nonlocal total
        for item in sorted(directory.iterdir()):
            if linked(item):
                raise ValueError("Symlinks and junctions are not allowed")
            if item.is_dir():
                collect(item)
            elif item.is_file():
                files[item.relative_to(root).as_posix()] = item
                total += item.stat().st_size
                if len(files) > MAX_FILES or total > MAX_BYTES:
                    raise ValueError("Package file count or size out of bounds")
            else:
                raise ValueError("Unsupported package file")

    collect(root)
    payloads = snapshot(files, lambda name: files[name].read_bytes(), kind)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in sorted(payloads.items()):
            info = zipfile.ZipInfo(root.name + "/" + name, (2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content)
    raw = buffer.getvalue()
    read_archive(raw, kind)

    # Link a completed temporary file into place without replacing an existing archive.
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(dir=target.parent, prefix=".workbuddy-", suffix=".partial", delete=False) as temporary:
            temporary_path = Path(temporary.name)
            temporary.write(raw)
            temporary.flush()
            os.fsync(temporary.fileno())
        os.link(temporary_path, target)
    finally:
        if temporary_path is not None:
            temporary_path.unlink()


def main(args):
    if len(args) == 3 and args[0] == "--inspect" and args[2] in ("project", "expert"):
        archive = Path(args[1])
        if linked(archive) or not archive.is_file():
            raise ValueError("Archive must be a regular file")
        with archive.open("rb") as stream:
            raw = stream.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError("ZIP size out of bounds")
        root, files = read_archive(raw, args[2])
        print(json.dumps({"root": root, "sha256": hashlib.sha256(raw).hexdigest(),
                          "files": {name: base64.b64encode(data).decode("ascii") for name, data in files.items()}}))
    elif len(args) == 2 or (len(args) == 3 and args[2] == "project"):
        pack(Path(args[0]).absolute(), Path(args[1]), args[2] if len(args) == 3 else "expert")
    else:
        raise ValueError("Usage: zip-package.py DIRECTORY ARCHIVE [project] | --inspect ZIP project|expert")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (KeyError, TypeError, AttributeError, ValueError, OSError, zipfile.BadZipFile) as error:
        sys.exit(str(error))
