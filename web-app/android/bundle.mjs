import { build } from "vite"
import react from "@vitejs/plugin-react"
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { copyFileSync, readFileSync, writeFileSync } from "node:fs"
import "../scripts/prepare-model.mjs"
const home = dirname(fileURLToPath(import.meta.url))
const to = resolve(home, "build/site")
await build({
  configFile: false,
  envFile: false,
  root: resolve(home, "site"),
  publicDir: resolve(home, "../public"),
  plugins: [react()],
  build: {
    outDir: to,
    emptyOutDir: true,
    target: "chrome74",
    cssTarget: "chrome74",
    modulePreload: false,
    chunkSizeWarningLimit: 1100,
  },
})
copyFileSync(resolve(home, "start.js"), resolve(to, "start.js"))
const jsLicenses = ["react", "react-dom", "scheduler", "zod", "lucide-react"]
  .map((name) => name + "\n" + readFileSync(resolve(home, "../node_modules", name, "LICENSE"), "utf8"))
  .join("\n\n")
writeFileSync(
  resolve(to, "credits.txt"),
  jsLicenses +
    "\n\nGujarat AGMARKNET prices via data.gov.in, Government Open Data License India, resource 9ef84268-d588-465a-a308-a864a43d0070. Mandi archive by vivekg7. Per-quintal prices are converted to INR per 20 kg. Rajkot and Junagadh APMC daily rates are already per 20 kg. Weather by Open-Meteo.\n",
)

import { mkdirSync } from "node:fs"
import { markets, mergeDays, stateRates, archiveIndex, priceLines } from "../lib/market.ts"
import { supported, terms, advice } from "../lib/vision.ts"
import quotes from "../lib/quotes.json" with { type: "json" }
import history from "../lib/history.json" with { type: "json" }
import direct from "../lib/yard-prices.json" with { type: "json" }

// Reuse the web version's rules, including yard precedence and unit conversion.
const assets = resolve(home, "build/assets")
mkdirSync(resolve(assets, "markets"), { recursive: true })
writeFileSync(resolve(assets, "native.json"), JSON.stringify({ markets, crops: Object.entries(supported), terms, advice }))
const examples = archiveIndex(quotes,history,direct,"2026-12-29")
for (const [index, market] of markets.entries()) {
  const days = mergeDays(market, stateRates(market, quotes, history, "2026-12-29", true), direct)
  if (!days.length) throw Error("Missing market data for " + market)
  writeFileSync(resolve(assets, "markets", index + ".json"), JSON.stringify(days.map(day=>({...day,lines:priceLines(day,examples)}))))
}
