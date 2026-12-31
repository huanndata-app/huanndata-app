// Sarox Plangton 2.0 calibration and abstention plus a strict leaf-only filter.
export function classify(logits, meta) {
  if (!logits || logits.length !== meta.labels.length || !logits.every(Number.isFinite)) return null
  const c = meta.calibration,
    T = c.temperature
  const scaled = Array.from(logits, (x) => x / T)
  const max = Math.max(...scaled),
    idx = scaled.indexOf(max)
  const sum = scaled.reduce((acc, z) => acc + Math.exp(z - max), 0)
  const score = 1 / sum,
    energy = -T * (max + Math.log(sum))
  if (energy > c.energy_threshold || score < c.abstain_threshold || meta.restrict.includes(idx))
    return { label: "", score: 0 }
  return { label: meta.labels[idx], score }
}


// The mobile bridge mirrors this API. Never renormalize across just the requested crop.
export function fieldMatch(values, meta, crop) {
  const n = meta.labels.length
  if (!values || values.length !== 2*n || !values.every(Number.isFinite)) return null
  let i = 0
  for (let j=1; j<n; j++) if (values[j] > values[i]) i=j
  if (!meta.enabled.includes(i) || values[n+i] < meta.similarity[i] ||
      !meta.labels[i].startsWith(crop+"|leaf|")) return null
  let sum=0
  for (let j=0; j<n; j++) sum+=Math.exp(values[j]-values[i])
  const score=1/sum
  return score>=meta.minimum ? {label:meta.labels[i], score, field:true} : null
}
export function inspectLeaf(outputs, meta, field, crop) {
  const base=classify(outputs.logits.data,meta)
  if (!["cotton","castor","onion","pearl_millet"].includes(crop)) return base
  const extra=fieldMatch(outputs.field?.data,field,crop)
  if (crop!=="cotton") return extra || {label:"",score:0}
  if (base?.label?.startsWith("cotton|leaf|") && extra && base.label!==extra.label)
    return {label:"",score:0}
  return extra || base
}
