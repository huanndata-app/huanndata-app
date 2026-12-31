import { type Feed, type CropIndex, archiveIndex, stateRates, yardDay, yardLinks } from "./market"
import { today } from "./farm"

type Phone = {
  appearance?(): string
  settings?(): void
  inspectLeaf?(id: string, jpeg: string, crop: string): void
  selectedMarket?(): string
  selectMarket?(yard: string): void
  backup(json: string): void
  savePhoto(url: string): void
  share(message: string, images: string): void
  speak(text: string): void
  listen(): void
  openWeb(): void
}
declare global {
  interface Window {
    AnnadataAndroid?: Phone
  }
}
export const phone =
  typeof window !== "undefined" && window.location.origin === "https://appassets.androidplatform.net"
    ? window.AnnadataAndroid
    : undefined

export function phoneScan(jpeg: string, crop: string) {
  const native = phone
  if (!native?.inspectLeaf || !crop) return undefined
  return new Promise<string>((resolve) => {
    const request = crypto.randomUUID()
    const event = "leaf-" + request
    const error = "AI તપાસ પૂરી થઈ નથી. મુખ્ય સ્ક્રીન પર પાન તપાસો ખોલીને ફરી પ્રયત્ન કરો."
    const done = (value: string) => {
      window.removeEventListener(event, answer)
      clearTimeout(timer)
      resolve(value)
    }
    const answer = (e: Event) => done((e as CustomEvent<string>).detail || error)
    const timer = setTimeout(() => done(error), 180000)
    window.addEventListener(event, answer)
    try {
      native.inspectLeaf!(request, jpeg, crop)
    } catch {
      done(error)
    }
  })
}

// The APK can retrieve a fixed set of public data feeds, without account cookies.
async function read(path: string, signal: AbortSignal) {
  const result = await fetch("/data/" + path, {
    signal,
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  })
  if (!result.ok) throw Error("Feed unavailable")
  return result
}
export let liveExamples: CropIndex | undefined
export async function marketRequest(query: URLSearchParams, signal: AbortSignal) {
  if (!phone) return fetch("/api/market?" + query, { signal })
  const m = query.get("m") || "",
    day = query.get("date"),
    checked = today()
  if (day && Object.hasOwn(yardLinks, m)) {
    const data =
      m === "રાજકોટ"
        ? await (await read("rajkot/" + day, signal)).json()
        : await Promise.all(
            [1, 2, 3].map(async (group) => (await read("junagadh/" + day + "/" + group, signal)).text()),
          )
    const result = yardDay(m, day, checked, data)
    return new Response(JSON.stringify(result ? [result] : []))
  }
  const pull = async (path: string) => (await read(path, signal)).json() as Promise<Feed>
  const [latest, history] = await Promise.all([
    pull("states").catch(() => null),
    pull("history").catch(() => null),
  ])
  if (!signal.aborted && latest) liveExamples = archiveIndex(latest, null, [], checked)
  return new Response(JSON.stringify(stateRates(m, latest, history, checked)))
}
