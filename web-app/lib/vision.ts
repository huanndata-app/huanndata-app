export type Stats = { yellow: number; green: number; brown: number; light: number }
export type Photo = { url: string; summary: Stats }
export async function preparePhoto(file: File): Promise<Photo> {
  if (file.size > 20000000 || !/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))
    throw Error("20 MB સુધીનો JPG, PNG કે WebP ફોટો પસંદ કરો.")
  const img = await createImageBitmap(file)
  if (
    img.width * img.height > 40000000 ||
    Math.min(img.width, img.height) < 100 ||
    Math.max(img.width / img.height, img.height / img.width) > 20
  ) {
    img.close()
    throw Error("અયોગ્ય ફોટો")
  }
  const canvas = document.createElement("canvas")
  const shrink = Math.min(1, 1100 / Math.max(img.width, img.height))
  canvas.width = Math.max(1, Math.round(img.width * shrink))
  canvas.height = Math.max(1, Math.round(img.height * shrink))
  const c = canvas.getContext("2d")!
  c.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  const url = canvas.toDataURL("image/jpeg", 0.86)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height)
  return { url, summary: stats(pixels.data) }
}
export function stats(p: Uint8ClampedArray) {
  let y = 0,
    g = 0,
    b = 0,
    l = 0,
    count = 0
  for (let i = 0; i + 3 < p.length; i += 16) {
    const red = p[i],
      green = p[i + 1],
      blue = p[i + 2]
    count++
    l += (red + green + blue) / 3
    if (green > red * 1.07 && green > blue * 1.17 && green > 40) g++
    else if (red > 105 && green > 95 && blue < green * 0.72 && red > green * 0.9 && red < green * 1.38) y++
    else if (red > 55 && red > green * 1.27 && green > blue * 1.16 && red < 218) b++
  }
  return {
    green: Math.round((100 * g) / count),
    yellow: Math.round((100 * y) / count),
    brown: Math.round((100 * b) / count),
    light: Math.round(l / count),
  }
}
export const supported: Record<string, string> = {
  મગફળી: "groundnut",
  ટમેટા: "tomato",
  બટેટા: "potato",
  મકાઈ: "maize",
  ઘઉં: "wheat",
  ડાંગર: "rice",
  કપાસ: "cotton",
  એરંડા: "castor",
  બાજરી: "pearl_millet",
  ડુંગળી: "onion",
  દ્રાક્ષ: "grape",
  સોયાબીન: "soybean",
  કેળાં: "banana",
  કેરી: "mango",
  રીંગણ: "brinjal",
  શેરડી: "sugarcane",
  લીંબુ: "citrus",
  નાળિયેર: "coconut",
  કેપ્સિકમ: "pepper_bell",
}
export const terms: Record<string, string> = {
  healthy: "સ્વસ્થ પાન જેવો દેખાવ",
  iris_yellow: "આઇરિસ યલો સ્પોટ જેવાં લક્ષણો",
  leaf_spots_blight: "પાન પર ટપકાં અથવા સુકારા જેવાં લક્ષણો",
  alternaria_blight: "અલ્ટરનેરિયા સુકારા જેવાં લક્ષણો",
  hairy_caterpillar: "રૂંવાટીદાર ઇયળની અસર જેવાં લક્ષણો",
  curl: "પાન વળી જવાનાં લક્ષણો",
  herbicide_like: "નીંદણનાશકની અસર જેવાં લક્ષણો",
  reddening: "પાનમાં લાલાશ",
  variegation: "પાનમાં અસમાન રંગની છટા",
  early_blight: "વહેલો સુકારો",
  late_blight: "પાછોતરો સુકારો",
  bacterial_spot: "જીવાણુજન્ય ટપકાં",
  leaf_mold: "પાન પર ફૂગ",
  septoria_leaf_spot: "સેપ્ટોરિયાનાં ટપકાં",
  spider_mites: "કથીરી",
  target_spot: "ગોળ ટપકાં",
  yellow_leaf_curl_virus: "પીળાં વળેલાં પાન",
  mosaic_virus: "મોઝેક",
  early_leaf_spot: "વહેલા ટપકાંનો રોગ",
  late_leaf_spot: "પાછોતરા ટપકાંનો રોગ",
  nutrient_deficiency: "પોષક તત્ત્વોની ઊણપ",
  rust: "ગેરુ",
  alternaria_leaf_spot: "અલ્ટરનેરિયાનાં ટપકાં",
  bacterial_blight: "જીવાણુજન્ય સુકારો",
  fusarium_wilt: "ફ્યુઝેરિયમ સુકારો",
  verticillium_wilt: "વર્ટિસિલિયમ સુકારો",
  bacterial_leaf_blight: "પાનનો જીવાણુજન્ય સુકારો",
  bacterial_leaf_streak: "પાન પર જીવાણુજન્ય પટ્ટા",
  blast: "બ્લાસ્ટ રોગ",
  brown_spot: "ભૂરાં ટપકાં",
  downy_mildew: "તળછારો",
  hispa: "હિસ્પા જીવાત",
  tungro: "ટુંગ્રોની અસર",
  aphid: "મોલો",
  leaf_rust: "પાનનો ગેરુ",
  leaf_blight: "પાનનો સુકારો",
  powdery_mildew: "ભૂકી છારો",
  mite: "કથીરી",
  septoria: "સેપ્ટોરિયા",
  tan_spot: "બદામી ટપકાં",
  yellow_rust: "પીળો ગેરુ",
  common_rust: "સામાન્ય ગેરુ",
  gray_leaf_spot: "રાખોડી ટપકાં",
  fall_armyworm: "લશ્કરી ઇયળ",
  grasshopper: "તીડ",
  leaf_beetle: "પાન ખાનાર ભમરો",
  leaf_spot: "પાનનાં ટપકાં",
  streak_virus: "પટ્ટાના રોગનાં લક્ષણો",
  mosaic: "મોઝેક",
  red_rot: "લાલ સડો",
  yellow_leaf: "પાનની પીળાશ",
  leaf_rot: "પાનનો સડો",
  black_sigatoka: "કાળા સિગાટોકા",
  insect_pest: "જીવાતની અસર",
  anthracnose: "એન્થ્રેકનોઝ",
  bacterial_canker: "જીવાણુજન્ય કેન્કર",
  cutting_weevil: "પાન કાપતી સૂંઢિયાળી જીવાત",
  die_back: "ડાળીનો સુકારો",
  gall_midge: "ગાલ મિજ",
  sooty_mould: "કાળી ફૂગ",
  leaf_miner: "પર્ણ સુરંગિયું",
  red_rust: "લાલ ગેરુ",
  little_leaf: "નાનાં પાનનો રોગ",
  black_rot: "કાળો સડો",
  cordana: "કોર્ડાના ટપકાં",
  pestalotiopsis: "પેસ્ટાલોટિઓપ્સિસ",
  ash_weevil: "રાખોડી સૂંઢિયાળો ભમરો",
  white_mold: "સફેદ ફૂગ",
}
export type ClassResult = { score: number; label: string; field?: boolean }
export const advice =
  "પાનની બંને બાજુ અને આખો છોડ તપાસો. દવા કે છંટકાવનો નિર્ણય લેતાં પહેલાં કૃષિ નિષ્ણાત પાસે ખાતરી કરાવો."
export function prediction(top: ClassResult | undefined, crop: string, s: Stats) {
  if (s.light < 35 || s.light > 230 || s.green + s.yellow + s.brown < 6)
    return "પ્રકાશ અથવા પાનનો ભાગ પૂરતો નથી. સાદી પૃષ્ઠભૂમિ સામે કુદરતી પ્રકાશમાં નજીકથી ફરી ફોટો લો."
  if (!top) return "AI મોડેલ લોડ થઈ શક્યું નથી. ઇન્ટરનેટ તપાસો અથવા નિષ્ણાતને ફોટો મોકલો."
  const [match, organ, symptom] = String(top.label).split("|")
  if (
    match !== supported[crop] ||
    organ !== "leaf" ||
    !symptom ||
    !Number.isFinite(top.score) ||
    top.score < 0.8 ||
    top.score > 1
  )
    return "પસંદ કરેલા પાકના પાન સાથે વિશ્વસનીય મેળ મળ્યો નથી. સાદી પૃષ્ઠભૂમિ સામે પાનને મધ્યમાં રાખી ફરી પ્રયાસ કરો."
  if (top.field && terms[symptom])
    return "પ્રાયોગિક AI · સંભવિત મેળ – "+terms[symptom]+"\nઆ અંતિમ નિદાન નથી."
  return (
    "AI મુજબ સંભવિત મેળ – " +
    (terms[symptom] || symptom.replaceAll("_", " ")) +
    " (મોડેલ સ્કોર " +
    Math.round(100 * top.score) +
    "%). આ અંતિમ નિદાન નથી."
  )
}
export function analyze(url: string, crop: string, s: Stats): Promise<string> {
  if (!supported[crop])
    return Promise.resolve("આ પાક માટે AI ઓળખ ઉપલબ્ધ નથી. ફોટાની નોંધ નિષ્ણાતને મોકલી શકો છો.")
  if (s.light < 35 || s.light > 230 || s.green + s.yellow + s.brown < 6)
    return Promise.resolve(prediction(undefined, crop, s))
  return new Promise((resolve) => {
    let worker: Worker
    try {
      worker = new Worker("/vision.js", { type: "module" })
    } catch {
      return resolve(prediction(undefined, crop, s))
    }
    const finish = (item?: ClassResult) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(prediction(item, crop, s))
    }
    const timer = setTimeout(() => finish(), 75000)
    worker.onmessage = (e) => finish(e.data)
    worker.onerror = () => finish()
    const binary = atob(url.split(",")[1])
    worker.postMessage({crop:supported[crop],photo:new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))], { type: "image/jpeg" })})
  })
}
