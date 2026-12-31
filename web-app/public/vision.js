import * as ort from "./models/ort.wasm.min.mjs"
import { inspectLeaf } from "./scores.mjs"
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = new URL("./models/", self.location.href).href
async function get(path) {
  const r = await fetch(new URL("./models/" + path, self.location.href), { cache: "force-cache" })
  if (!r.ok) throw Error("Missing model asset")
  return r
}
self.onmessage = async ({ data }) => {
  try {
    const [field, meta, weights, image] = await Promise.all([
      get("field.json").then((r) => r.json()),
      get("labels.json").then((r) => r.json()),
      get("sarox-v2.onnx").then((r) => r.arrayBuffer()),
      createImageBitmap(data.photo),
    ])
    const { crop_size: n, resize_size: r, mean, std } = meta.preprocessing
    const canvas = new OffscreenCanvas(n, n)
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, n, n)
    const size = (Math.min(image.width, image.height) * n) / r
    ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, n, n)
    image.close()
    const pixels = ctx.getImageData(0, 0, n, n).data
    const raw = new Float32Array(n * n * 3)
    for (let ch = 0; ch < 3; ch++)
      for (let i = 0; i < n * n; i++) raw[ch * n * n + i] = (pixels[i * 4 + ch] / 255 - mean[ch]) / std[ch]
    const session = await ort.InferenceSession.create(new Uint8Array(weights), {
      executionProviders: ["wasm"],
    })
    const result = await session.run({ input: new ort.Tensor("float32", raw, [1, 3, n, n]) })
    self.postMessage(inspectLeaf(result,meta,field,data.crop))
  } catch {
    self.postMessage(null)
  }
}
