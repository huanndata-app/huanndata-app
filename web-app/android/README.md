# હું અન્નદાતા • Android

એપ ખોલતાં **બજાર ભાવ**માં યાર્ડ અને તારીખ પસંદ કરો. અહીં પેકેજ સાથે આવેલા સંગ્રહિત ભાવ જ દેખાય છે. નવા ભાવ માટે **નવા ભાવ અને પાકની શોધ** ખોલો. **પાન તપાસો · AI**માં પાક પસંદ કરો, કૅમેરા અથવા ગેલેરીથી પાનનો ફોટો ઉમેરો અને **પાન તપાસો** દબાવો. આ ઝડપી તપાસનો રિપોર્ટ સાચવાતો નથી.

**સંપૂર્ણ એપ**માં હવામાન, ખેતર, હિસાબ, બૅકઅપ અને સાચવી શકાય એવા સ્કેન રિપોર્ટ મળે છે. નામ, પાક, જમા-ખર્ચ અને સાચવેલા રિપોર્ટ આ ફોનમાં જ રહે છે. તારીખવાળા સંગ્રહિત ભાવ અને પાનની AI તપાસ ઇન્ટરનેટ વગર ચાલે છે. નવા ભાવ અને હવામાન મેળવવા ઇન્ટરનેટ જરૂરી છે.

## નોંધો એક ઉપકરણથી બીજામાં લઈ જવી

1. જૂની એપમાં **મારું ખેતર → સંચાલન → નકલ ડાઉનલોડ કરો** પસંદ કરો.
2. નવી એપમાં **મારું ખેતર → સંચાલન → પાછી મેળવો** પસંદ કરો અને સાચવેલી JSON ફાઇલ ખોલો.
3. બૅકઅપથી નવી એપની હાલની નોંધો બદલાશે. પહેલાં ત્યાંની કોઈ જરૂરી નોંધો હોય તો તેમની અલગ નકલ લો. બૅકઅપમાં સંપર્કો અને હિસાબ પણ છે, એટલે ફાઇલ ખાનગી રાખો.

ફોટા સાચવેલા રિપોર્ટમાં સામેલ થતા નથી. જરૂર હોય તો રિપોર્ટમાંથી ફોટો અલગ સાચવો. ફોનની એપ કાઢતાં કે તેનો ડેટા સાફ કરતાં પહેલાં બૅકઅપ લો. વેબ અને ફોનની નોંધો આપમેળે સિંક થતી નથી.

## Building the Android package

The APK includes the Android CPU runtime for arm64-v8a, armeabi-v7a, x86_64 and x86, and bundles the React screens, Gujarati fonts, dated rate snapshots, original branding, ONNX model and WASM runtime. Only packaged scripts run in the app. A WebView serves local content over a reserved HTTPS origin. The native layer fetches fixed market feeds, opens Android pickers, delegates speech and sharing, and writes backups to destinations chosen by the user. External sites, including the optional private web version, open in the system browser.

Use Android 8.0 or later. QuickActivity renders prices and runs ONNX Runtime for Android directly, including when Android System WebView is unavailable. The full dashboard targets Android System WebView 74 and newer. Update WebView where possible. Both Android scan screens use the native CPU runtime. The browser version uses WebAssembly SIMD, module workers and OffscreenCanvas. Browser features and voice support vary by device. A model match is preliminary and should be checked with a local crop expert.

From the `web-app` directory, use Node 22.13 or newer, a JDK with Java 8 source support, Android SDK platform 36, build-tools 36.0.0, Bash, curl, sha256sum, unzip and zip. The build verifies the SHA-256 of Microsoft's ONNX Runtime Android 1.22.0 AAR from Maven Central. Set ORT_AAR to use a pre-downloaded copy. Set `ANDROID_HOME` to the SDK root. A headless Java runtime with `ECJ_JAR` pointing to Eclipse ECJ 3.40 is also supported.

```sh
npm ci
npm test
npm run typecheck
export KEYSTORE=/private/path/annadata.p12
export SIGN_PASS_FILE=/private/path/signing-password
bash android/build.sh
```

Use an external keystore with a private key under alias `annadata` or set `KEY_ALIAS`. The build reads the keystore password from the first line of the external file. Keep the same key and increase the manifest version code for upgrades. Signing files, the optional owner-only `APP_WEB_URL` value and APKs stay outside version control. The public source contains no owner session or farm data. The build checks model integrity, signs and verifies the APK, and prints its SHA-256 digest. Output is `android/build/Hu_Annadata.apk`.

See the [web app documentation](../README.md) for data sources, software notices and AI limitations.
