"""Fetch only pinned training data into the specified external directory."""

import hashlib
import json
import sys
import urllib.request
from pathlib import Path

dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)
for key, info in json.loads(
    Path(__file__).with_name("sources.json").read_text()
).items():
    path = dest / (key + "0.parquet")
    source = path if path.exists() else path.with_suffix(".part")
    if source != path:
        urllib.request.urlretrieve(info["url"], source)
    with source.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != info["sha256"]:
            raise ValueError(f"Invalid data for {key}")
    if source != path:
        source.replace(path)
    print(key, "verified")
