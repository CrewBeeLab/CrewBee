"""Deterministic native ZIP; never extracts, deletes, overwrites or follows symlinks."""
import pathlib
import sys
import zipfile
import hashlib
import io
import json
import os
import re
import tempfile
import stat

root = pathlib.Path(sys.argv[1]).absolute()
target = pathlib.Path(sys.argv[2])
def linked(item):
    return item.is_symlink() or bool(getattr(item.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)

if linked(root) or not root.is_dir():
    raise ValueError("Package root must be a regular directory")
if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", root.name):
    raise ValueError("Unsafe archive root name")
payloads = {}
def collect(directory):
    for item in sorted(directory.iterdir()):
        if linked(item):
            raise ValueError("Symlinks and junctions are not allowed")
        if item.is_file():
            payloads[item.relative_to(root).as_posix()] = item.read_bytes()
        elif item.is_dir():
            collect(item)
        else:
            raise ValueError("Unsupported package file")

collect(root)
manifest = json.loads(payloads[".codebuddy-plugin/plugin.json"])
expected = {".codebuddy-plugin/plugin.json", "settings.json", "crewbee-projection.json", "README.md"}
for name in manifest["agents"]:
    if not re.fullmatch(r"\./agents/[a-z0-9]+(?:-[a-z0-9]+)*\.md", name):
        raise ValueError("Invalid native agent path")
    expected.add(name[2:])
for name in [manifest["avatar"], *(member["avatar"] for member in manifest["members"])]:
    if not re.fullmatch(r"avatars/[a-z0-9]+(?:-[a-z0-9]+)*\.png", name):
        raise ValueError("Invalid native avatar path")
    expected.add(name)
sums = json.loads(payloads["checksums.json"])
if set(sums) != expected or set(payloads) != expected | {"checksums.json"}:
    raise ValueError("Native package allowlist mismatch")
for name, digest in sums.items():
    if hashlib.sha256(payloads[name]).hexdigest() != digest:
        raise ValueError("Checksum mismatch: " + name)

# Validate and snapshot all input before creating any output archive.
buffer = io.BytesIO()
with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for name, content in sorted(payloads.items()):
        info = zipfile.ZipInfo(root.name + "/" + name, (2020, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, content)
buffer.seek(0)
with zipfile.ZipFile(buffer) as archive:
    if archive.testzip() is not None:
        raise ValueError("ZIP CRC verification failed")

# A failed write must not leave a final-looking ZIP or replace an existing one.
with tempfile.NamedTemporaryFile(dir=target.parent, prefix=".workbuddy-", suffix=".partial", delete=False) as temporary:
    temporary_path = pathlib.Path(temporary.name)
    try:
        temporary.write(buffer.getvalue())
        temporary.flush()
        os.fsync(temporary.fileno())
    except BaseException:
        temporary.close()
        temporary_path.unlink()
        raise
try:
    os.link(temporary_path, target)  # atomic create, fails if target already exists
finally:
    temporary_path.unlink()
