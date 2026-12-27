// Keep the two repository parts outside public/ so builds ship just one copy.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const target = fileURLToPath(new URL("../public/models/sarox-v2.onnx", import.meta.url))
const expected = "6eb6858fecc1a35ebf42702b9a1bd74e47bec8384f97b4e12a173b87b14d3c75"
const digest = (data) => createHash("sha256").update(data).digest("hex")

if (!existsSync(target) || digest(readFileSync(target)) !== expected) {
  const model = Buffer.concat(
    ["00", "01"].map(part => readFileSync(new URL("../model-parts/sarox-v2.onnx." + part, import.meta.url)))
  )
  if (digest(model) !== expected) throw new Error("Incomplete model data. Restore both files in model-parts/.")
  const temp = target + "." + process.pid + ".tmp"
  writeFileSync(temp, model)
  renameSync(temp, target)
}
