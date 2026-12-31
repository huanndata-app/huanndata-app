import test from "node:test"
import assert from "node:assert/strict"
import { applyDisplay, nice, plotLabel, reportText, tr } from "../lib/display.ts"
import { crops, places } from "../lib/farm.ts"
import { markets } from "../lib/market.ts"
import { supported, terms } from "../lib/vision.ts"
import dictionary from "../lib/strings.json" with { type: "json" }

test("Language changes translate the built-in catalogue and leave farm names alone", () => {
  const original = markets.slice()
  for (const language of ["hi", "en"]) {
    applyDisplay({ language, mode: "system" })
    for (const name of [...crops, ...Object.keys(places), ...markets, ...Object.values(terms)]) {
      assert.doesNotMatch(tr(name), /[\u0a80-\u0aff]/, name)
    }
    for (const key of Object.keys(dictionary)) {
      assert.ok(tr(key).trim())
      assert.doesNotMatch(tr(key), /[\u0a80-\u0aff]/, key)
    }
    assert.ok(plotLabel("મારી વાડી · કપાસ").startsWith("મારી વાડી · "))
  }
  assert.deepEqual(markets,original)
  assert.equal(nice("2026-12-30", true), "30 Dec 2026")
  applyDisplay({ language:"gu", mode:"dark" })
  assert.equal(nice("2026-12-30", true), "30 ડિસે 2026")
})
test("Unsupported crops and old photo notes cannot masquerade as diagnoses", () => {
  assert.equal(supported["જીરું"], undefined)
  const saved = "AI તપાસ માટે પાનનો નજીકથી લીધેલો ફોટો જરૂરી છે.\n\nફોટામાં લીલો રંગ 0%, પીળો 45% અને ભૂરો 36%."
  for (const language of ["gu","hi","en"]) {
    applyDisplay({language,mode:"system"})
    const note = reportText(saved,false)
    assert.ok(note.includes("AI"))
    assert.doesNotMatch(note, /%|પાનનો|leaf|पत्ते/)
    assert.doesNotMatch(reportText(saved,true), /%/)
  }
})
test("Native and browser results use the same translated disease and retain the model score", () => {
  const result = "AI મુજબ સંભવિત મેળ – વહેલો સુકારો"
  for (const [language, expected] of [["gu","વહેલો સુકારો"],["hi","अगेती झुलसा"],["en","Early blight"]]) {
    applyDisplay({language,mode:"light"})
    const native = reportText(result + "\nમોડેલ સ્કોર 92% · આ અંતિમ નિદાન નથી.",true)
    const browser = reportText(result + " (મોડેલ સ્કોર 92%). આ અંતિમ નિદાન નથી.",true)
    assert.equal(native,browser)
    assert.ok(native.includes("92%") && native.includes(expected))
  }
})
