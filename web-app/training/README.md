# Hu Annadata 1.3 experimental leaf classifier

The app ships a local image classifier. It does not need an API key, a cloud training job, or a separate inference server. QuickActivity calls Leaf.scores and Leaf.classify. The Android dashboard calls AnnadataAndroid.inspectLeaf with a JPEG and a crop ID. The browser calls the worker in public/vision.js. Inference takes place on the device. User photos are excluded from training.

## Reproduce the trained layer

Use Python 3.12 and a scratch directory outside the repository. These steps replace the derived model files in the checkout. They are optional for app builds.

```sh
python -m venv /tmp/annadata-venv
. /tmp/annadata-venv/bin/activate
python -m pip install -r training/requirements.txt
data=$(mktemp -d)
export OPENBLAS_NUM_THREADS=2
python training/download.py "$data"
python training/extract.py "$data"
python training/train.py "$data"
python training/export.py "$data"
node scripts/prepare-model.mjs
npm test
```

The four image collections and their creators are credited in [NOTICE.txt](../public/models/NOTICE.txt). See [sources.json](sources.json) for pinned revisions and SHA-256 digests. Review source terms before reuse. Use the raw onion and cotton sets. Each downloaded parquet file comes from the upstream train partition. The evaluation split here is internal to these collections.

## Method

- Apply EXIF orientation, central 87.5% crop, resize to 224 square and normalize. Extract 384 pooled features from the bundled Sarox model. Its original weights stay fixed.
- Merge related leaf spot and blight labels for onion and the two Alternaria labels for castor. Drop three nonspecific castor images. Retain 9,361 examples grouped by filename heuristics and 64-bit difference hashes at Hamming distance up to four. There are 2,794 groups. Grouping reduces duplication but cannot guarantee farm or plant independence.
- Use 5,619 examples to fit a class-balanced multinomial logistic regression on normalized features. Calibrate temperature on 1,867 validation images. Require a score of 0.82 and class-centroid similarity at or above the class training fifth percentile. Suppress outputs with fewer than eight accepted validation predictions or precision below 0.82. This leaves 15 active classes out of 16, including healthy appearances. The new cotton jassid label is disabled.
- Keep the original logits and append the derived ONNX output. The first 16 entries contain calibrated logits, then 16 cosine similarities. Apply crop, quality and conflict checks separately in the app. A conflict between two accepted cotton labels produces an uncertain result.

## Held-out evaluation

The table measures only the added classifier with its score, similarity and class filters. It excludes the phone camera, app resizing, crop selection, image quality rules and the original classifier. These numbers do not measure performance on independent farms.

| Crop | Held out | Answered | Correct | Incorrect | Abstained |
|---|---:|---:|---:|---:|---:|
| Onion | 162 | 118 | 106 | 12 | 44 |
| Castor | 196 | 143 | 132 | 11 | 53 |
| Cotton | 434 | 294 | 287 | 7 | 140 |
| Pearl millet | 1,083 | 779 | 761 | 18 | 304 |
| Total | 1,875 | 1,334 | 1,286 | 48 | 541 |

Lighting, backgrounds, phone compression and unrelated crops can affect the result. Some labels describe visible symptoms with multiple possible causes. The model cannot identify every condition or confirm a cause, and it should not determine treatment. Cumin and unlisted crops remain available for photo notes only.
