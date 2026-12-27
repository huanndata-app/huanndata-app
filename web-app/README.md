# હું અન્નદાતા • AI Khedut

ગુજરાતી ખેતી સહાયકનું ખાનગી પ્રથમ સંસ્કરણ. ફોન અથવા કમ્પ્યુટરના બ્રાઉઝરમાં ખૂલે છે.

## એપમાં શરૂઆત

1. ઉપર પ્રોફાઇલમાંથી નામ અને હવામાન માટે નજીકનું શહેર પસંદ કરો. શરૂઆતમાં જૂનાગઢ દેખાશે.
2. **મારું ખેતર** ખોલીને ખેતરનું નામ, પાક, વિસ્તાર અને વાવણીની તારીખ ઉમેરો. હિસાબ અને કામને ખેતર સાથે જોડી શકો છો.
3. **પાક સ્કેન કરો** માં સાચો પાક પસંદ કરો. કુદરતી પ્રકાશમાં પાનનો નજીકથી ફોટો લો. આખા છોડ અને જીવાતના વૈકલ્પિક ફોટા નિષ્ણાત સાથે શેર કરવા માટે છે. AI ફક્ત પાનનો ફોટો તપાસે છે.
4. **રિપોર્ટ સાચવો** ફક્ત લખાણ સાચવે છે. પેજ છોડતા પહેલાં જરૂર હોય તો ફોટો ડાઉનલોડ કરો. WhatsApp લિંક માત્ર લખાણ તૈયાર કરે છે. ફોનની શેર સુવિધા સાથે ફોટા મોકલી શકાય છે.
5. **બજાર ભાવ** માં પાકના નામ પર દબાવીને વજન પ્રમાણે અંદાજિત ભાવ ગણો. જૂના ભાવ અને તારીખ વગરના ભાવ ફરી ચકાસો.
6. **મારું ખેતર → સંચાલન** માં ખેતરનો સામાન નોંધો અને JSON બૅકઅપ લો. બૅકઅપમાં સંપર્કો અને હિસાબ પણ છે. ફાઇલ ખાનગી રાખો. બૅકઅપ પાછું મેળવતાં હાલની નોંધો બદલાશે.

## Software

The GitHub copy stores the unmodified AI model in two binary parts in `model-parts/`. The standard `npm run dev` and `npm run build` commands assemble and verify `public/models/sarox-v2.onnx` locally before starting. No separate model download, account or manual setup is required. If you run the bundler directly, first run `node scripts/prepare-model.mjs`.


The phone-first web application uses React, TypeScript, Vinext, a Cloudflare Worker and a D1 database. It uses private hosted sign-in. No Firebase project, API secret or public GitHub deployment is required. This source package is not an Android APK or a Flutter project.

- Install Node.js 24 and npm. From the folder containing package.json run `npm ci`, then `npm run dev`. Open the loopback address printed by the server. The local development copy uses browser storage on localhost or 127.0.0.1 if hosted identity is absent. It does not read the private hosted database. Avoid exposing the development server on a public interface.
- Run `npm run typecheck`, `npm test` and `npm run build` for checks and the production build. The app's D1 schema is in `drizzle/0000_books.sql`. The public copy of the hosting manifest includes the D1 binding. It deliberately omits the private site identifier. Local development and builds require no private site access. Keep hosted identifiers and any credentials out of this repository. Replacing the host requires a trusted identity gateway, origin protection and equivalent bindings. Never accept identity headers from the public internet.
- The application stores an independently validated book for each signed-in account. Updates compare the revision with the server record. If there is a conflict, reload and apply your last edit again. Local preview data is separate. The authenticated deployment is for the owner alone.
- Source overview: `app/Anndata.tsx` contains navigation and forms. Dashboard, Scanner and Manage handle market/weather, field reports and backup. `app/api` handles private records and feed retrieval. `lib` contains types, validation, market parsers and hooks. `public/vision.js` runs a CPU model in a dedicated browser worker. The ZIP excludes personal records, credentials, test uploads and installed development dependencies.

## Data and limitations

- [Open-Meteo](https://open-meteo.com/en/docs) provides forecast data. The API receives selected city coordinates. The forecast is for a nearby city, not a measurement in the field. The fallback for Junagadh is a limited, dated forecast for 28 December 2026 through 2 January 2027. It expires automatically. Check service terms before commercial rollout.
- Rates are rupees per 20 kg. [Junagadh prices via Keshod.in](https://keshod.in/en/mandi/) and [APMC Rajkot](https://apmcrajkot.com/) supply public market information. Parsers may need maintenance if page markup changes. The Junagadh reference data is dated 26 December 2026. The Rajkot ticker had no trade date when accessed on 28 December 2026. The app keeps checked and quoted dates separate. Changes in rates are not forecasts.
- [Sarox Plangton 2.0](https://huggingface.co/sarang-sketch/sarox-agriDetect) and the ONNX Runtime Web CPU assets are bundled so no third-party inference account is needed. Approximately 30 MB of assets load on first supported AI scan. Weights are unmodified. See public/models/NOTICE.txt and the included licenses. Review the model card and dataset terms before any commercial use.
- The leaf check only reports a class for the selected crop. The model's rejection thresholds, an organ check and a simple image-quality check apply. A score is not a probability that a local diagnosis is correct. The image colour percentages describe the whole frame, including its background. The model has not been validated by this project in local fields. Obtain expert confirmation before using a treatment. No pesticide or dosage is prescribed.
- The assistant matches Gujarati keywords to current records and retrieved data. It is not a general language model. Speech support and microphone permissions depend on the browser. Voice input may be processed by the browser's speech service. Alerts appear inside the app. The app does not send messages automatically.
- This private release covers the farmer workflow. Separate multi-user administration, live satellite data, yield and price prediction, insurance, drone and government-service integrations are outside this release.

## Attribution

The owner-supplied logo comes from huanndata-app/huanndata-app. The hero and crop illustrations were generated for this project. Gujarati font files are Noto Sans Gujarati, licensed under the SIL Open Font License in public/font-license.txt. Model and runtime notices are in public/models.
