"""Fit a small crop classifier on frozen 384-dimensional image features.
Only public dataset names in GROUPS are allowed into the split and fit.
"""

import re
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import minimize_scalar
from scipy.special import softmax
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.preprocessing import normalize

D = Path(sys.argv[1])
GROUPS = {
    "onion": (
        "onion",
        ["iris_yellow", "leaf_spots_blight", "healthy", "leaf_spots_blight"],
    ),
    "castor": (
        "castor",
        [
            "alternaria_blight",
            "alternaria_blight",
            None,
            "hairy_caterpillar",
            "healthy",
        ],
    ),
    "cotton2": (
        "cotton",
        [
            "bacterial_blight",
            "curl",
            "healthy",
            "herbicide_like",
            "jassid",
            "reddening",
            "variegation",
        ],
    ),
    "millet": ("pearl_millet", ["healthy", "blast", "rust"]),
}


def load():
    xs = []
    ys = []
    hashes = []
    groups = []
    keys = []
    for k, (crop, labels) in GROUPS.items():
        data = dict(np.load(D / (k + ".npz")))
        for i, y in enumerate(data["Y"]):
            symptom = labels[y]
            if symptom is None:
                continue
            label = crop + "|leaf|" + symptom
            if label not in keys:
                keys.append(label)
            name = str(data["N"][i]).lower()
            stem = re.sub(r"_jpg\.rf\..*|\..*$", "", name)
            # Keep variants of a camera capture and near-duplicates in one fold.
            if k == "millet":
                stem = re.sub(r"(normal)\d+(dsc_)", r"\1\2", stem)
            if k == "onion":
                stem = re.sub(r"(_\d)$", "", stem)
            if k == "cotton2":
                stem = stem[:-1]
            groups.append(k + "/" + stem)
            xs.append(data["X"][i])
            ys.append(keys.index(label))
            hashes.append(data["H"][i])
    parent = list(range(len(groups)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    seen = {}
    h = np.asarray(hashes, dtype=np.uint64)
    for i, name in enumerate(groups):
        if name in seen:
            parent[root(i)] = root(seen[name])
        seen[name] = i
        for j in np.flatnonzero(np.bitwise_count(h[:i] ^ h[i]) <= 4):
            parent[root(i)] = root(j)
    return (
        normalize(np.asarray(xs, dtype=float)),
        np.asarray(ys),
        np.array([root(i) for i in range(len(groups))]),
        keys,
    )


X, y, g, labels = load()
folds = list(
    StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=1127).split(X, y, g)
)
train = np.concatenate([f[1] for f in folds[:3]])
val = folds[3][1]
test = folds[4][1]
assert (
    not set(g[train]) & set(g[val])
    and not set(g[train]) & set(g[test])
    and not set(g[test]) & set(g[val])
)
print(
    "examples",
    len(y),
    "groups",
    len(set(g)),
    len(train),
    len(val),
    len(test),
    flush=True,
)
model = LogisticRegression(C=35, max_iter=500, tol=1e-6, class_weight="balanced").fit(
    X[train], y[train]
)
assert len(model.classes_) == len(labels)
z = model.decision_function(X)


def loss(t):
    return -np.mean(
        np.log(
            np.maximum(1e-12, softmax(z[val] / t, axis=1)[np.arange(len(val)), y[val]])
        )
    )


T = minimize_scalar(loss, bounds=(0.35, 3.5), method="bounded").x
p = softmax(z / T, axis=1)
centers = normalize(
    np.stack([X[train[y[train] == i]].mean(axis=0) for i in range(len(labels))])
)
similarity = X @ centers.T
limits = np.array(
    [np.percentile(similarity[train[y[train] == i], i], 5) for i in range(len(labels))]
)
pred = p.argmax(axis=1)
conf = p.max(axis=1)
take = (conf >= 0.82) & (similarity[np.arange(len(y)), pred] >= limits[pred])
accepted = []
for i, label in enumerate(labels):
    mask = val[(pred[val] == i) & take[val]]
    reliable = len(mask) >= 8 and np.mean(y[mask] == i) >= 0.82
    if reliable:
        accepted.append(i)
    else:
        take[pred == i] = False
    print(i, label, len(mask), int(np.sum(y[mask] == i)), reliable)
print("T", T)
for split in [val, test]:
    for crop in ["all"] + [v[0] for v in GROUPS.values()]:
        idx = (
            split
            if crop == "all"
            else np.array([j for j in split if labels[y[j]].startswith(crop + "|")])
        )
        keep = idx[take[idx]]
        print(
            crop,
            len(idx),
            round(np.mean(y[idx] == pred[idx]), 3),
            len(keep),
            np.sum(pred[keep] == y[keep]),
            round(np.mean(pred[keep] == y[keep]), 3),
        )
np.savez(
    D / "fit.npz",
    W=model.coef_ / T,
    B=model.intercept_ / T,
    C=centers,
    thresholds=limits,
    labels=labels,
    accepted=accepted,
    test=test,
    pred=pred,
    y=y,
    take=take,
    conf=conf,
)
