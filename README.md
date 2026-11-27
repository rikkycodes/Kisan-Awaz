# Kisan Awaaz — voice-first offer check for onion farmers (Nashik)

Run: `docker compose up --build` then open http://localhost:3000 (no API keys needed).
Chrome speech recognition needs localhost or HTTPS. Use `?demo=1` for a scripted run, or the demo chips with no microphone.

Dev: `npm install && npm run dev` · Tests: `npm test`

How it works: speech (browser SpeechRecognition mr-IN/hi-IN) → regex number parser → read-back confirmation → deterministic calculation (net = mandi price − km × ₹1.5) → spoken verdict. All prices are DEMO DATA in `src/mandis.json`; swap in the Agmarknet / data.gov.in API behind `src/logic.ts`. No LLM is used, so no secrets are required.
Failure handling: low confidence or empty speech → repeat prompt → number fields after two failures; unsupported crops are refused; odd values trigger a stricter read-back.
