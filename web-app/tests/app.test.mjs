import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import { schema, initial, money, weatherUrl } from "../lib/farm.ts"
import { markets, mergeDays, stateRates, yardDay, onDay, dateOK, per20, searchCrop } from "../lib/market.ts"
import { prediction, stats, supported } from "../lib/vision.ts"
import { classify } from "../public/scores.mjs"
const labels = JSON.parse(readFileSync("public/models/labels.json", "utf8"))
test("validates records before saving or importing", () => {
  assert.deepEqual(schema.parse(initial), initial)
  assert.ok(!schema.safeParse({ ...initial, city: "unknown" }).success)
  assert.ok(!schema.safeParse({ ...initial, contacts: [{ id: "c", name: "test", phone: "999" }] }).success)
  assert.ok(
    !schema.safeParse({ ...initial, stock: [{ id: "s", name: "test", quantity: -1, unit: "kg" }] }).success,
  )
  assert.deepEqual(schema.parse({ ...initial, stock: undefined }).stock, [])
})
test("owner data is isolated and stale writes fail", () => {
  const db = new DatabaseSync(":memory:")
  db.exec(readFileSync("drizzle/0000_books.sql", "utf8"))
  const put = db.prepare("INSERT OR IGNORE INTO farm_books (owner_id,payload) VALUES (?,?)")
  const update = db.prepare(
    "UPDATE farm_books SET payload=?,revision=revision+1 WHERE owner_id=? AND revision=?",
  )
  const first = db.prepare("SELECT payload FROM farm_books WHERE owner_id=?")
  assert.equal(put.run("A", "a").changes, 1)
  assert.equal(put.run("A", "overwritten").changes, 0)
  put.run("B", "b")
  assert.equal(update.run("saved", "A", 1).changes, 1)
  assert.equal(update.run("old", "A", 1).changes, 0)
  assert.equal(first.get("B").payload, "b")
  assert.equal(first.get("A").payload, "saved")
  db.close()
})
const readData = (path) => JSON.parse(readFileSync("lib/" + path + ".json", "utf8"))
const quotes = readData("quotes"),
  history = readData("history"),
  direct = readData("yard-prices")
const checked = "2026-12-29"
const archive = (m) => mergeDays(m, stateRates(m, quotes, history, checked, true), direct)
test("each Gujarat yard has unique, dated, positive prices", () => {
  assert.equal(markets.length, 164)
  assert.equal(new Set(markets).size, markets.length)
  assert.equal(schema.safeParse({ ...initial, market: "unknown" }).success, false)
  for (const market of markets) {
    assert.ok(schema.safeParse({ ...initial, market }).success)
    const days = archive(market)
    assert.ok(days.length)
    for (const { date, rows } of days) {
      assert.ok(dateOK(date, checked))
      assert.ok(rows.length)
      assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
      for (const [name, a, b] of rows) {
        assert.ok(name && name.length <= 80 && a > 0 && (b === undefined || b >= a))
      }
    }
  }
})
test("quintal conversion and historical modal prices never fill missing days", () => {
  assert.equal(per20(2880), 576)
  assert.equal(per20(2501), 500.2)
  assert.equal(per20(null), 0)
  const days = archive("અમદાવાદ")
  assert.deepEqual(
    onDay(days, "2026-12-29").rows.find((r) => r[0] === "કાચાં કેળાં"),
    ["કાચાં કેળાં", 200, 350],
  )
  assert.deepEqual(
    onDay(days, "2026-12-23").rows.find((r) => r[0] === "કાચાં કેળાં"),
    ["કાચાં કેળાં", 220],
  )
  assert.equal(onDay(days, "2026-12-27"), undefined)
  assert.equal(dateOK("2026-02-31", checked), false)
  assert.equal(dateOK("2026-12-30", checked), false)
  assert.equal(searchCrop("બટાટા"), "બટેટા")
})
test("yard filters date, keeps both groups, drops zeroes and never scales twice", () => {
  const item = { jansi_gujarati_name: "કપાસ", date: checked, lowrate: "1840", highrate: "2021" }
  const day = yardDay("રાજકોટ", checked, checked, {
    data: [item, { ...item, date: "2026-12-27", jansi_gujarati_name: "જીરું" }],
    datas: [{ ...item, jansi_type: "veg", jansi_gujarati_name: "મેથી" }],
  })
  assert.deepEqual(day.rows, [
    ["કપાસ", 1840, 2021],
    ["મેથીની ભાજી", 1840, 2021],
  ])
  const html = "<tr><td>1</td><td>મગફળી</td><td>1330</td><td>1605</td><td>1430</td></tr>"
  assert.equal(yardDay("જૂનાગઢ", checked, checked, [html.replace("1330", "0")]), null)
  assert.deepEqual(yardDay("જૂનાગઢ", checked, checked, [html]).rows, [["મગફળી", 1330, 1605]])
  assert.equal(archive("રાજકોટ")[0].rows.length, 75)
  assert.equal(archive("જૂનાગઢ")[0].rows.length, 54)
  assert.deepEqual(archive("રાજકોટ")[0].rows[0], ["કપાસ બી.ટી.", 1830, 1955])
  assert.equal(onDay(archive("જૂનાગઢ"), "2026-12-25"), undefined)
  assert.equal(mergeDays("રાજકોટ", archive("જૂનાગઢ")).length, 0)
  assert.equal(money((1330 * 100) / 20), "₹6,650")
  assert.equal(money(-25), "−₹25")
})
test("only the public city coordinates are sent to the forecast service", () => {
  const url = new URL(weatherUrl("જૂનાગઢ"))
  assert.equal(url.host, "api.open-meteo.com")
  assert.equal(url.searchParams.get("timezone"), "Asia/Kolkata")
  assert.equal(url.searchParams.get("forecast_days"), "7")
})
test("photo statistics and poor-light warning", () => {
  assert.deepEqual(stats(new Uint8ClampedArray([40, 160, 55, 255])), {
    green: 100,
    yellow: 0,
    brown: 0,
    light: 85,
  })
  assert.match(prediction(undefined, "કપાસ", { light: 5, green: 5, brown: 30, yellow: 20 }), /પ્રકાશ/)
})
test("every enabled crop has leaf labels in the bundled model", () => {
  const field=JSON.parse(readFileSync("public/models/field.json","utf8"))
  for (const name of Object.values(supported))
    assert.ok(
      [...labels.labels,...field.enabled.map(i=>field.labels[i])].some((label) => label.startsWith(name + "|leaf|")),
      name,
    )
})
test("unknown, low confidence and mismatched results abstain", () => {
  const v = new Array(labels.labels.length).fill(0),
    s = { green: 50, brown: 5, yellow: 9, light: 100 }
  assert.equal(classify(v, labels).label, "")
  v[labels.labels.indexOf("groundnut|leaf|healthy")] = 24
  const top = classify(v, labels)
  assert.match(prediction(top, "મગફળી", s), /સ્વસ્થ/)
  assert.match(prediction(top, "કપાસ", s), /વિશ્વસનીય મેળ/)
  assert.match(prediction({ ...top, score: 0.79 }, "મગફળી", s), /વિશ્વસનીય મેળ/)
  assert.match(prediction({ label: "cotton|whole_plant|healthy", score: 1 }, "કપાસ", s), /વિશ્વસનીય મેળ/)
  assert.equal(classify([NaN], labels), null)
})
