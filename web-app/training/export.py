"""Append a trained linear head to the pinned ONNX graph, preserving original logits."""

import base64
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto
from onnx import helper as h
from onnx import numpy_helper as nh

source = Path(sys.argv[1])
root = Path(__file__).resolve().parents[1]
base = b"".join(
    (root / "model-parts" / ("sarox-v2.onnx." + i)).read_bytes() for i in ["00", "01"]
)
assert (
    hashlib.sha256(base).hexdigest()
    == "6eb6858fecc1a35ebf42702b9a1bd74e47bec8384f97b4e12a173b87b14d3c75"
)
weights = dict(np.load(source / "fit.npz"))
labels = weights["labels"].tolist()
n = len(labels)
extra = onnx.GraphProto()
matrix = np.vstack([weights["W"], weights["C"]]).astype("float32")
bias = np.concatenate([weights["B"], np.zeros(n)]).astype("float32")
extra.initializer.extend(
    [nh.from_array(matrix, "field_w"), nh.from_array(bias, "field_b")]
)
extra.node.extend(
    [
        h.make_node("LpNormalization", ["mean_10"], ["field_unit"], axis=1, p=2),
        h.make_node("Gemm", ["field_unit", "field_w", "field_b"], ["field"], transB=1),
    ]
)
extra.output.append(
    h.make_tensor_value_info("field", TensorProto.FLOAT, ["batch", n * 2])
)
fragment = extra.SerializeToString()
# For this checksum-pinned input the graph length is a four-byte varint at byte 26.
offset = 30
old_size = 19540857


def varint(x):
    return bytes([((x >> (7 * i)) & 127) + (128 if i < 3 else 0) for i in range(4)])


assert base[offset - 5 : offset] == b"\x3a" + varint(old_size)
patch = varint(old_size + len(fragment))
built = (
    base[: offset - 4]
    + patch
    + base[offset : offset + old_size]
    + fragment
    + base[offset + old_size :]
)
onnx.checker.check_model(built)
parts = {
    "graphLength": patch.hex(),
    "graphSuffix": base64.b64encode(fragment).decode(),
    "sha256": hashlib.sha256(built).hexdigest(),
}
(root / "model-parts" / "field.json").write_text(
    json.dumps(parts, separators=(",", ":")) + "\n"
)
settings = {
    "labels": labels,
    "enabled": weights["accepted"].tolist(),
    "similarity": weights["thresholds"].round(7).tolist(),
    "minimum": 0.82,
}
(root / "public" / "models" / "field.json").write_text(
    json.dumps(settings, indent=2) + "\n"
)
print("Checked", n, "classes", len(built), "bytes", parts["sha256"])
