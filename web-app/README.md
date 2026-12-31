# હું અન્નદાતા • AI Khedut

ગુજરાતી ખેતી સહાયકનું ખાનગી પ્રથમ સંસ્કરણ. ફોન અથવા કમ્પ્યુટરના બ્રાઉઝરમાં ખૂલે છે.

## એપમાં શરૂઆત

1. ઉપર પ્રોફાઇલમાંથી નામ અને હવામાન માટે નજીકનું શહેર પસંદ કરો. શરૂઆતમાં જૂનાગઢ દેખાશે.
2. **મારું ખેતર** ખોલીને ખેતરનું નામ, પાક, વિસ્તાર અને વાવણીની તારીખ ઉમેરો. હિસાબ અને કામને ખેતર સાથે જોડી શકો છો.
3. **પાક સ્કેન કરો** માં સાચો પાક પસંદ કરો. કુદરતી પ્રકાશમાં પાનનો નજીકથી ફોટો લો. આખા છોડ અને જીવાતના વૈકલ્પિક ફોટા નિષ્ણાત સાથે શેર કરવા માટે છે. AI ફક્ત પાનનો ફોટો તપાસે છે.
4. **રિપોર્ટ સાચવો** ફક્ત લખાણ સાચવે છે. પેજ છોડતા પહેલાં જરૂર હોય તો ફોટો ડાઉનલોડ કરો. WhatsApp લિંક માત્ર લખાણ તૈયાર કરે છે. ફોનની શેર સુવિધા સાથે ફોટા મોકલી શકાય છે.
5. **બજાર ભાવ** માં યાર્ડ પસંદ કરો. છેલ્લો ઉપલબ્ધ દિવસ આપમેળે દેખાશે. કૅલેન્ડર કે તારીખનાં બટનથી બીજો દિવસ પસંદ કરો. ભાવ પ્રતિ 20 કિલો છે. પાકનું નામ દબાવીને બીજા વજનની રકમ ગણો.
6. **મારું ખેતર → સંચાલન** માં ખેતરનો સામાન નોંધો અને JSON બૅકઅપ લો. બૅકઅપમાં સંપર્કો અને હિસાબ પણ છે. ફાઇલ ખાનગી રાખો. બૅકઅપ પાછું મેળવતાં હાલની નોંધો બદલાશે.

## Software

The GitHub copy stores the original model in two binary parts and the additional classifier as a checked graph fragment in `model-parts/`. The standard `npm run dev` and `npm run build` commands assemble and verify `public/models/sarox-v2.onnx` locally before starting. No separate model download, account or manual setup is required. If you run the bundler directly, first run `node scripts/prepare-model.mjs`.


The phone-first web application uses React, TypeScript, Vinext, a Cloudflare Worker and a D1 database. It uses private hosted sign-in. No Firebase project, API secret or public GitHub deployment is required. This source package is not an Android APK or a Flutter project.

- Install Node.js 24 and npm. From the folder containing package.json run `npm ci`, then `npm run dev`. Open the loopback address printed by the server. The local development copy uses browser storage on localhost or 127.0.0.1 if hosted identity is absent. It does not read the private hosted database. Avoid exposing the development server on a public interface.
- Run `npm run typecheck`, `npm test` and `npm run build` for checks and the production build. The app's D1 schema is in `drizzle/0000_books.sql`. The public copy of the hosting manifest includes the D1 binding. It deliberately omits the private site identifier. Local development and builds require no private site access. Keep hosted identifiers and any credentials out of this repository. Replacing the host requires a trusted identity gateway, origin protection and equivalent bindings. Never accept identity headers from the public internet.
- The application stores an independently validated book for each signed-in account. Updates compare the revision with the server record. If there is a conflict, reload and apply your last edit again. Local preview data is separate. The authenticated deployment is for the owner alone.
- Source overview: `app/Anndata.tsx` contains navigation and forms. Dashboard, Scanner and Manage handle market/weather, field reports and backup. `app/api` handles private records and feed retrieval. `lib` contains types, validation, market parsers and hooks. `public/vision.js` runs a CPU model in a dedicated browser worker. The ZIP excludes personal records, credentials, test uploads and installed development dependencies.

## Data and limitations

- [Open-Meteo](https://open-meteo.com/en/docs) provides forecast data. The API receives selected city coordinates. The forecast is for a nearby city, not a measurement in the field. The fallback for Junagadh is a limited, dated forecast for 28 December 2026 through 2 January 2027. It expires automatically. Check service terms before commercial rollout.
- All rates are in INR per 20 kg. The [Rajkot](https://www.apmcrajkot.com/daily_rates) and [Junagadh](https://apmcjunagadh.org/daily-rates) APMC reports use that unit directly. Where present they take precedence over the statewide series on the same day.
- Gujarat reports from the Ministry of Agriculture and Farmers Welfare, AGMARKNET via [data.gov.in](https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi), resource 9ef84268-d588-465a-a308-a864a43d0070, under the [Government Open Data License – India](https://www.data.gov.in/government-open-data-license-india). The [Mandi data mirror](https://github.com/vivekg7/mandi/tree/data) provides the latest per-variety ranges and a rolling 30-day modal history. Values are divided by five and commodity names translated for display. No endorsement is implied.
- The 29 December 2026 snapshot covers 164 reporting yards. Trade dates are separate from retrieval dates. A single historical price means the modal rate. Days without data remain empty. The server refreshes the selected yard on demand. These sources may lag or be unavailable. The device caches up to 35 days per visited yard. No private farm records or photos go to these feeds.
- [Sarox Plangton 2.0](https://huggingface.co/sarang-sketch/sarox-agriDetect) and the ONNX Runtime Web CPU assets are bundled so no third-party inference account is needed. Approximately 30 MB of assets load on first supported AI scan. The original weights are unchanged. [Training and evaluation](training/README.md) covers the added experimental classifier. See public/models/NOTICE.txt and the included licenses. Review the model card and dataset terms before any commercial use.
- The leaf check only reports a class for the selected crop. The model's rejection thresholds, an organ check and a simple image-quality check apply. A score is not a probability that a local diagnosis is correct. The model has not been validated by this project in local fields. Obtain expert confirmation before using a treatment. No pesticide or dosage is prescribed.
- The assistant matches Gujarati keywords to current records and retrieved data. It is not a general language model. Speech support and microphone permissions depend on the browser. Voice input may be processed by the browser's speech service. Alerts appear inside the app. The app does not send messages automatically.
- This private release covers the farmer workflow. Separate multi-user administration, live satellite data, yield and price prediction, insurance, drone and government-service integrations are outside this release.

## Attribution

The owner-supplied logo comes from huanndata-app/huanndata-app. The hero and crop illustrations were generated for this project. Gujarati font files are Noto Sans Gujarati, licensed under the SIL Open Font License in public/font-license.txt. Model and runtime notices are in public/models.
