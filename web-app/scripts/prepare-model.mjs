// Both the immutable upstream model and the derived model have pinned checksums.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const target = fileURLToPath(new URL("../public/models/sarox-v2.onnx", import.meta.url))
const baseHash = "6eb6858fecc1a35ebf42702b9a1bd74e47bec8384f97b4e12a173b87b14d3c75"
const digest = (data) => createHash("sha256").update(data).digest("hex")
const field = JSON.parse(readFileSync(new URL("../model-parts/field.json", import.meta.url), "utf8"))

if (!existsSync(target) || digest(readFileSync(target)) !== field.sha256) {
  const base = Buffer.concat(
    ["00", "01"].map(part => readFileSync(new URL("../model-parts/sarox-v2.onnx." + part, import.meta.url)))
  )
  if (digest(base) !== baseHash) throw new Error("Incomplete model data. Restore both model parts.")
  // training/export.py verifies the graph offsets and checks the complete ONNX graph.
  const end = 30 + 19540857
  const model = Buffer.concat([
    base.subarray(0,26), Buffer.from(field.graphLength,"hex"), base.subarray(30,end),
    Buffer.from(field.graphSuffix,"base64"), base.subarray(end),
  ])
  if (digest(model) !== field.sha256) throw new Error("Invalid field model. Restore model-parts/field.json.")
  const temp = target + "." + process.pid + ".tmp"
  writeFileSync(temp, model)
  renameSync(temp, target)
}
