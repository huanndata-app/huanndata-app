import dictionary from "./strings.json" with {type:"json"}

const words: Record<string, string[]> = dictionary
export type Preferences = { language: "gu"|"hi"|"en"; mode: "light"|"dark"|"system"; dark?: boolean }
export const defaults:Preferences = {language:"gu",mode:"system"}
let language = defaults.language
export function applyDisplay(pref: Preferences) {
  language=pref.language
  if(typeof document==="undefined") return
  const dark=pref.mode==="system" ? pref.dark ?? window.matchMedia("(prefers-color-scheme: dark)").matches : pref.mode==="dark"
  const root=document.documentElement
  root.lang=language
  document.body.style.removeProperty("background-color")
  document.body.style.removeProperty("color")
  root.dataset.theme=dark?"dark":"light"
  document.title=tr("હું અન્નદાતા")
}
export const locale = () => language + "-IN"
function exact(k:string){
  return Object.hasOwn(words,k) ? words[k][language==="en"?0:language==="hi"?1:2] ?? k : k
}
// Only call for app-owned labels. Form values, crop IDs and user notes stay canonical.
export function tr(s:string) {
  const key=s.trim()
  if (Object.hasOwn(words,key)) return s.replace(key,()=>exact(key))
  return s.replace(/[\u0a80-\u0aff]+|[A-Za-z]+/g,exact)
}
export function plotLabel(plot:string){
  const end=plot.lastIndexOf(" · ")
  return end<0?plot:plot.slice(0,end+3)+tr(plot.slice(end+3))
}
const months={
  gu:"જાન્યુ ફેબ્રુ માર્ચ એપ્રિલ મે જૂન જુલાઈ ઑગસ્ટ સપ્ટે ઑક્ટો નવે ડિસે".split(" "),
  hi:"जन फ़र मार्च अप्रैल मई जून जुलाई अगस्त सित अक्तू नव दिस".split(" "),
  en:"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "),
}
export function nice(d:string,year=false){
  const [y,m,day]=d.split("-")
  const month=months[language][Number(m)-1]
  return day && month ? Number(day)+" "+month+(year?" "+y:"") : d
}
export const noAI = "આ પાક માટે AI તપાસ ઉપલબ્ધ નથી. ફોટો અને તમારી નોંધ કૃષિ નિષ્ણાતને મોકલી શકો છો."
export const manual = "ફક્ત ફોટાની નોંધ. AI તપાસ કરી નથી."
export function reportText(saved:string,available:boolean){
  // Old versions appended pixel percentages, including on photos never analysed by AI.
  const text=saved.split("\n\nફોટામાં લીલો રંગ ")[0]
  if(!available)return tr(noAI)
  const prefix="પ્રાયોગિક AI · સંભવિત મેળ – "
  if(text.startsWith(prefix))return tr(prefix)+tr(text.slice(prefix.length).split("\n")[0])+"\n"+tr("આ અંતિમ નિદાન નથી.")
  if(!text.startsWith("AI મુજબ સંભવિત મેળ – "))return tr(text)
  const match=text.match(/^AI મુજબ સંભવિત મેળ – (.+?)(?: \(મોડેલ સ્કોર |\nમોડેલ સ્કોર )(\d+)%/)
  if(!match)return tr(text)
  return tr("AI મુજબ સંભવિત મેળ –")+" "+tr(match[1])+"\n"+tr("મોડેલ સ્કોર")+" "+match[2]+tr("% · આ અંતિમ નિદાન નથી.")
}
