"""Build a PC sharing kit from a fixed list of public files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
root = Path(__file__).resolve().parent
files = ["manifest.json", "bridge.js", "probe.js", "worker.js", "urls.js", "使用说明.txt"]
output = root / "comment-research-pc.zip"
with ZipFile(root / "docs/comment-reader.zip") as src:
    assert set(files) == set(src.namelist()) and src.testzip() is None
    for name in files:
        if src.read(name) != (root / "extension" / name).read_bytes():
            raise ValueError("Run package.py before packaging")
with ZipFile(output, "w", ZIP_DEFLATED) as z:
    z.write(root / "distribution/Start.html", "Start.html")
    for name in files:
        z.write(root / "extension" / name, "comment-reader/" + name)
with ZipFile(output) as z:
    assert z.testzip() is None and len(z.namelist()) == 7
print(hashlib.sha256(output.read_bytes()).hexdigest(), output.name)
