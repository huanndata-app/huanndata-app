import hashlib
import io
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import pyarrow.parquet as pq
from PIL import Image, ImageOps

d = Path(sys.argv[1])
root = Path(__file__).resolve().parents[1]
base = b"".join(
    (root / "model-parts" / ("sarox-v2.onnx." + i)).read_bytes() for i in ["00", "01"]
)
assert (
    hashlib.sha256(base).hexdigest()
    == "6eb6858fecc1a35ebf42702b9a1bd74e47bec8384f97b4e12a173b87b14d3c75"
)
m = onnx.load_model_from_string(base)
m.graph.output.append(
    onnx.helper.make_tensor_value_info(
        "mean_10", onnx.TensorProto.FLOAT, ["batch", 384]
    )
)
o = ort.SessionOptions()
o.intra_op_num_threads = 3
s = ort.InferenceSession(m.SerializeToString(), o)
mean = np.array([0.485, 0.456, 0.406], np.float32)
sd = np.array([0.229, 0.224, 0.225], np.float32)


def prepare(b):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB")
    n = min(im.size) * 0.875
    x = (im.width - n) / 2
    y = (im.height - n) / 2
    img = im.resize((224, 224), Image.Resampling.BILINEAR, box=(x, y, x + n, y + n))
    ds = np.asarray(img.convert("L").resize((9, 8)), dtype="int32")
    dhash = np.packbits(ds[:, 1:] > ds[:, :-1]).view(np.uint64)[0]
    return ((np.asarray(img, dtype=np.float32) / 255 - mean) / sd).transpose(
        2, 0, 1
    ), dhash


def extract(group, source):
    start = time.time()
    lab = []
    fn = []
    dh = []
    features = []
    logits = []
    with ThreadPoolExecutor(4) as p:
        for batch in source:
            imgs = list(p.map(prepare, [a["image"]["bytes"] for a in batch]))
            px = np.stack([i[0] for i in imgs])
            y, f = s.run(None, {"input": px})
            lab.extend(a["label"] for a in batch)
            fn.extend(a["image"]["path"] for a in batch)
            dh.extend(i[1] for i in imgs)
            logits.extend(y)
            features.extend(f)
    np.savez(d / (group + ".npz"), X=features, Y=lab, N=fn, H=dh, L=logits)
    print(group, len(lab), np.bincount(lab), round(time.time() - start, 2), flush=True)


for k in ["onion", "castor", "cotton2", "millet"]:
    pqf = pq.ParquetFile(d / (k + "0.parquet"))
    extract(k, (a.to_pylist() for a in pqf.iter_batches(batch_size=16)))
