(function(){
  try{
    var choice=JSON.parse(window.AnnadataAndroid.appearance())
    document.documentElement.lang=choice.language
    document.documentElement.dataset.theme=choice.dark?"dark":"light"
    if(choice.dark){
      document.body.style.backgroundColor="#101c17"
      document.body.style.color="#edf6f1"
    }
    if(choice.language!=="gu"){
      var hi=choice.language==="hi"
      document.querySelector("h2").textContent=hi?"मैं अन्नदाता":"Hu Annadata"
      document.getElementById("starting").textContent=hi?"आपका खेत खुल रहा है…":"Opening your farm…"
    }
  }catch(e){}
})()
// This file also runs on devices that need a WebView update to load the app.
setTimeout(function () {
  var message = document.getElementById("starting")
  if (message)
    message.textContent =
      document.documentElement.lang==="en"?"Update Android System WebView and Chrome, then reopen the app.":
      document.documentElement.lang==="hi"?"Android System WebView और Chrome अपडेट करके ऐप फिर खोलें।":
      "એપ ખૂલી શકી નથી. Play Storeમાંથી Android System WebView અને Chrome અપડેટ કરીને ફરી ખોલો."
}, 12000)
if (!Object.hasOwn)
  Object.hasOwn = function (o, k) {
    return Object.prototype.hasOwnProperty.call(o, k)
  }
if (!crypto.randomUUID)
  crypto.randomUUID = function () {
    var bytes = crypto.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 15) | 64
    bytes[8] = (bytes[8] & 63) | 128
    return Array.from(bytes, function (b, i) {
      return ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0")
    }).join("")
  }
if (!AbortSignal.timeout)
  AbortSignal.timeout = function (ms) {
    var c = new AbortController()
    setTimeout(function () {
      c.abort()
    }, ms)
    return c.signal
  }

if (!Promise.allSettled)
  Promise.allSettled = function (values) {
    return Promise.all(Array.from(values, function (value) {
      return Promise.resolve(value).then(
        function (v) { return { status: "fulfilled", value: v } },
        function (e) { return { status: "rejected", reason: e } }
      )
    }))
  }
