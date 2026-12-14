"""Package only the six files intended for distribution."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent
with ZipFile(root/"docs"/"comment-reader.zip","w",ZIP_DEFLATED) as out:
    for name in ("manifest.json","urls.js","probe.js","worker.js","bridge.js","使用说明.txt"):
        out.write(root/"extension"/name,name)
