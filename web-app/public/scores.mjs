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
