import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  markets, mainCrops, priorityCrop, matchesCrop, indexPrices, priceLines, stateRates, mergeDays, archiveIndex,
} from "../lib/market.ts"
const data = name => JSON.parse(readFileSync("lib/" + name + ".json", "utf8"))
const [quotes, history, direct] = ["quotes","history","yard-prices"].map(data)
const checked = "2026-12-29"

test("All requested Roman spellings, common Gujarati aliases and distinct crops", () => {
  const terms = "Kapas Mangfali Jiru Dhana Arenda Tal Soyabin Ghau Bajri Tuver Mag Dungli Lasan Adad".split(" ")
  assert.equal(mainCrops.length,terms.length)
  for (const [i,q] of terms.entries()) {
    assert.deepEqual(mainCrops.filter(c => matchesCrop(c,c,q)), [mainCrops[i]])
  }
  assert.equal(priorityCrop("કાળા તલ"),"તલ")
  assert.equal(priorityCrop("તલી"),"તલ")
  assert.equal(priorityCrop("બાજરો"),"બાજરી")
  assert.equal(priorityCrop("કપાસિયા સ્થાનિક"),"")
  assert.equal(priorityCrop("તુવેરસીંગ"),"")
  assert.equal(matchesCrop("મગફળી","Groundnut","મગ"),false)
})

test("A comparison never crosses dates or gets counted as a local quote", () => {
  const d = {market:"જૂનાગઢ", date:checked, rows:[["મગ",1240],["મગ દેશી",1201,1350]]}
  const index = indexPrices([
    {...d,date:"2026-12-28",market:"રાજકોટ",rows:[["કપાસ",1890]]},
    {...d,market:"રાજકોટ",rows:[["મગ",1700],["જીરું",4330,4410]]},
  ])
  const lines=priceLines(d,index)
  assert.deepEqual(lines[0],{crop:"કપાસ"})
  assert.deepEqual(lines[2],{crop:"જીરું",other:"રાજકોટ",row:["જીરું",4330,4410]})
  assert.deepEqual(lines[10],{crop:"મગ",row:["મગ",1240]})
  assert.deepEqual(lines[14].row,["મગ દેશી",1201,1350])
})

test("Every day preserves all local varieties, with 14 priority slots and real same-day comparisons only", () => {
  const index = archiveIndex(quotes,history,direct,checked)
  const days = markets.flatMap(m => mergeDays(m,stateRates(m,quotes,history,checked,true),direct))
  const getKey = (m,d) => m+"|"+d
  const all = new Map(days.map(d=>[getKey(d.market,d.date),d.rows]))
  for (const d of days) {
    const lines=priceLines(d,index)
    assert.deepEqual(lines.slice(0,14).map(s=>s.crop),mainCrops)
    const local=lines.filter(s=>s.row && !s.other).map(s=>s.row)
    assert.deepEqual(local.slice().sort(),d.rows.slice().sort())
    for (const s of lines.filter(l=>l.other)) {
      assert.notEqual(s.other,d.market)
      assert.equal(priorityCrop(s.row[0]),s.crop)
      assert.ok(!local.some(r=>priorityCrop(r[0])===s.crop))
      assert.ok(all.get(getKey(s.other,d.date)).some(r=>JSON.stringify(r)===JSON.stringify(s.row)))
    }
    if (d.market==="રાજકોટ" && d.date===checked) {
      assert.ok(lines.slice(0,14).every(s=>s.row && !s.other))
    }
  }
})
