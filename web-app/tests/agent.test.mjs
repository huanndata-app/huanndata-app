import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { fieldMatch, inspectLeaf } from "../public/scores.mjs"
import { supported, terms, prediction } from "../lib/vision.ts"
import { applyDisplay, reportText } from "../lib/display.ts"

const field = JSON.parse(readFileSync("public/models/field.json", "utf8"))
const base = JSON.parse(readFileSync("public/models/labels.json", "utf8"))
const n = field.labels.length
function example(i) {
  const data = new Float32Array(2*n)
  data[i] = 30
  data[n+i] = 0.98
  return data
}
test("each enabled result has an offline report in all three languages", () => {
  assert.equal(Object.keys(supported).length, 19)
  assert.equal(supported["જીરું"], undefined)
  const logits = {data: new Float32Array(base.labels.length)}
  for (const i of field.enabled) {
    const [crop, , term] = field.labels[i].split("|")
    const name = Object.keys(supported).find(key => supported[key] === crop)
    assert.ok(name && terms[term], field.labels[i])
    const result = inspectLeaf({logits, field: {data: example(i)}}, base, field, crop)
    const text = prediction(result, name, {light: 120, green: 45, brown: 20, yellow: 0})
    assert.ok(text.includes(terms[term]))
    assert.doesNotMatch(text, /%/)
    for (const language of ["en", "hi", "gu"]) {
      applyDisplay({mode:"system", language})
      const report = reportText(text,true)
      if (language === "gu") assert.equal(report,text)
      else assert.doesNotMatch(report, /[\u0a80-\u0aff]/)
    }
  }
})
test("reject wrong crops, unreliable classes, low confidence, malformed scores and dissimilar examples", () => {
  const i = field.labels.indexOf("pearl_millet|leaf|rust")
  assert.equal(fieldMatch(example(i), field, "onion"), null)
  assert.equal(fieldMatch(example(field.labels.indexOf("cotton|leaf|jassid")), field, "cotton"), null)
  for (const values of [undefined, [], example(i).fill(NaN), example(i).fill(1), example(i).fill(0,n)]) {
    assert.equal(fieldMatch(values,field,"pearl_millet"),null)
  }
})
test("conflicting cotton predictions do not override each other", () => {
  const logits = {data: new Float32Array(base.labels.length)}
  const i = base.labels.findIndex((k,j) => k.startsWith("cotton|leaf|") && !base.restrict.includes(j) && !k.endsWith("|reddening"))
  assert.ok(i >= 0)
  logits.data[i] = 80
  const output = {logits,field:{data:example(field.labels.indexOf("cotton|leaf|reddening"))}}
  assert.equal(inspectLeaf(output, base, field, "cotton").label, "")
})
