"""Deterministic native ZIP; never extracts, deletes, overwrites or follows symlinks."""
import pathlib
import sys
import zipfile

root = pathlib.Path(sys.argv[1])
target = pathlib.Path(sys.argv[2])
with zipfile.ZipFile(target, "x", compression=zipfile.ZIP_DEFLATED) as archive:
    for item in sorted(root.rglob("*")):
        if item.is_symlink():
            raise ValueError("Symlinks are not allowed")
        if item.is_file():
            name = root.name + "/" + item.relative_to(root).as_posix()
            info = zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, item.read_bytes())
with zipfile.ZipFile(target) as archive:
    if archive.testzip() is not None:
        raise ValueError("ZIP CRC verification failed")
