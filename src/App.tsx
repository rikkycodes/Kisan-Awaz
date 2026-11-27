import { useEffect, useRef, useState } from "react";
import { compare, extract, MANDIS, UPDATED, RATE_PER_KM } from "./logic";

type L = "mr" | "hi";
type P = { offer?: number; qty?: number };
const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const T: Record<string, Record<L, string>> = {
  greet: { mr: "व्यापारी काय ऑफर देतो आहे? बोला.", hi: "व्यापारी क्या ऑफर दे रहा है? बोलिए." },
  noise: { mr: "आवाज नीट येत नाही, जवळ बोला.", hi: "आवाज़ साफ़ नहीं आ रही, पास बोलिए." },
  again: { mr: "समजले नाही. ऑफर आणि क्विंटल सांगा.", hi: "समझ नहीं आया. ऑफर और क्विंटल बताइए." },
  fix: { mr: "काय चुकले? फक्त तेच पुन्हा सांगा.", hi: "क्या गलत था? सिर्फ़ वही दोबारा बताइए." },
  yn: { mr: "हो किंवा नाही म्हणा.", hi: "हाँ या नहीं बोलिए." },
  unsup: { mr: "मी सध्या फक्त कांद्याचे भाव सांगू शकतो.", hi: "मैं अभी सिर्फ़ प्याज़ का भाव बता सकता हूँ." },
  range: { mr: "हे थोडे वेगळे वाटते. ", hi: "यह थोड़ा अलग लग रहा है. " },
  sug: { mr: "भाव दिवसभर बदलतो.", hi: "भाव दिनभर बदलता है." },
  nomic: { mr: "माइक चालत नाही. आकडे टाका.", hi: "माइक नहीं चल रहा. आँकड़े डालिए." },
};
const say = (t: string, l: L) => {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = l === "mr" ? "mr-IN" : "hi-IN"; u.rate = 0.9;
  speechSynthesis.speak(u);
};
const ALIAS: [string, RegExp][] = [["Lasalgaon", /lasalgaon|लासलगाव/], ["Pimpalgaon", /pimpalgaon|पिंपळगाव|पिंपलगाव/], ["Yeola", /yeola|येवला/], ["Chandwad", /chandwad|चांदवड/]];

export default function App() {
  const [lang, setLang] = useState<L>("mr");
  const [text, setText] = useState("");
  const [pend, setPend] = useState<P | null>(null);
  const [res, setRes] = useState<ReturnType<typeof compare> | null>(null);
  const [on, setOn] = useState(false);
  const [kp, setKp] = useState(false);
  const [f, setF] = useState({ o: "", q: "" });
  const [imp, setImp] = useState({ n: 0, red: 0, extra: 0 });
  const [alertAt, setAlertAt] = useState<number | null>(null);
  const stage = useRef<"offer" | "confirm" | "fix">("offer");
  const pr = useRef<P>({});
  const fails = useRef(0);
  const l = lang;

  const setP = (p: P | null) => { pr.current = p || {}; setPend(p); };
  const fail = () => {
    fails.current++;
    say(T.noise[l], l);
    if (fails.current >= 2) setKp(true);
  };
  const run = (p: P) => {
    stage.current = "offer"; setP(null); fails.current = 0;
    const r = compare(p.offer!, p.qty!);
    setRes(r);
    setImp(i => ({ n: i.n + 1, red: i.red + (r.verdict === "red" ? 1 : 0), extra: i.extra + r.total }));
    const v = r.verdict === "red" ? { mr: "ही ऑफर कमी आहे.", hi: "यह ऑफर कम है." } : r.verdict === "amber" ? { mr: "ही ऑफर ठीक आहे.", hi: "यह ऑफर ठीक है." } : { mr: "ही चांगली ऑफर आहे.", hi: "यह अच्छी ऑफर है." };
    const gain = r.total > 0 ? (l === "mr" ? ` भाडे वजा करून तुम्हाला ${r.total} रुपये जास्त मिळतील.` : ` भाड़ा घटाकर आपको ${r.total} रुपये ज़्यादा मिलेंगे.`) : "";
    say(`${r.best.name} ${l === "mr" ? "मध्ये दर" : "में दर"} ${r.best.price}.${gain} ${v[l]} ${l === "mr" ? "भाव सकाळी ९ वाजताचा आहे." : "भाव सुबह ९ बजे का है."} ${T.sug[l]}`, l);
  };
  const handle = (raw: string, conf = 1) => {
    const s = raw.toLowerCase();
    setText(raw);
    if (conf < 0.6 || !raw.trim()) return fail();
    if (stage.current === "confirm") {
      if (/\b(nahi|no)\b|नाही|नहीं/.test(s)) { stage.current = "fix"; return say(T.fix[l], l); }
      if (/\b(ho|ha|haan|yes|barobar)\b|हो|होय|हाँ|हां|बरोबर/.test(s)) return run(pr.current);
      return say(T.yn[l], l);
    }
    if (/tomato|टोमॅटो|टमाटर|garlic|लसूण|लहसुन|soy|सोयाबीन|grape|द्राक्ष|अंगूर/.test(s) && !/kanda|कांदा|कांदे|onion|प्याज/.test(s)) return say(T.unsup[l], l);
    const e = extract(raw);
    if (/phone|फोन/.test(s) && e.offer && !e.qty) { setAlertAt(e.offer); return say(l === "mr" ? `भाव ${e.offer} वर गेला तर फोन करतो.` : `भाव ${e.offer} के ऊपर गया तो फोन करूँगा.`, l); }
    if (!e.offer && !e.qty && /bhav|भाव|rate|dar|दर/.test(s)) {
      const m = MANDIS.find(x => ALIAS.find(a => a[0] === x.name)![1].test(s)) || MANDIS[0];
      return say(`${m.name} ${l === "mr" ? "मध्ये दर" : "में दर"} ${m.price}. ${l === "mr" ? "भाव सकाळी ९ वाजताचा आहे." : "भाव सुबह ९ बजे का है."}`, l);
    }
    const p: P = { ...(stage.current === "fix" ? pr.current : {}), ...(e.offer ? { offer: e.offer } : {}), ...(e.qty ? { qty: e.qty } : {}) };
    setP(p);
    if (!p.offer || !p.qty) { stage.current = "fix"; return say(T.again[l], l); }
    stage.current = "confirm";
    const odd = p.offer < 300 || p.offer > 8000 || p.qty > 500;
    say(`${odd ? T.range[l] : ""}${p.offer} ${l === "mr" ? "रुपये" : "रुपये"}, ${p.qty} ${l === "mr" ? "क्विंटल, बरोबर?" : "क्विंटल, सही?"}`, l);
  };
  const mic = () => {
    if (!SR) { setKp(true); return say(T.nomic[l], l); }
    const r = new SR();
    r.lang = l === "mr" ? "mr-IN" : "hi-IN";
    r.onstart = () => setOn(true);
    r.onresult = (ev: any) => { const a = ev.results[0][0]; handle(a.transcript, a.confidence || 1); };
    r.onerror = () => fail();
    r.onend = () => setOn(false);
    r.start();
  };
  useEffect(() => {
    if (new URLSearchParams(location.search).get("demo") === "1") {
      setTimeout(() => handle("Vyapari 1500 deto 40 kwintal kanda"), 800);
      setTimeout(() => handle("ho"), 4500);
    }
  }, []);

  const chips: [string, string][] = [["Offer 1500, 40 q", "Vyapari 1500 deto, 40 kwintal"], ["Offer 2000, 25 q", "Vyapari 2000 deto, 25 kwintal"], ["Garlic price?", "lasun bhav kay"]];
  return (
    <main>
      <header>
        <h1>किसान आवाज</h1>
        <button onClick={() => setLang(l === "mr" ? "hi" : "mr")} aria-label="Language">{l === "mr" ? "मराठी" : "हिन्दी"}</button>
      </header>
      <button className={"mic" + (on ? " on" : "")} aria-label="Tap to speak" onClick={mic}>🎤</button>
      <p className="tx" aria-live="polite">{text || T.greet[l]}</p>
      {pend && stage.current === "confirm" && (
        <div className="row">
          <span className="big">₹{pend.offer}</span><span className="big">{pend.qty} q</span>
          <button className="green" onClick={() => run(pend)} aria-label="Yes">✔</button>
          <button className="red" onClick={() => { stage.current = "fix"; say(T.fix[l], l); }} aria-label="No">✖</button>
        </div>
      )}
      {res && (
        <div className={"card " + res.verdict} role="status">
          <div>{res.verdict === "red" ? (l === "mr" ? "ऑफर कमी आहे" : "ऑफर कम है") : res.verdict === "amber" ? (l === "mr" ? "ऑफर ठीक आहे" : "ऑफर ठीक है") : (l === "mr" ? "चांगली ऑफर" : "अच्छी ऑफर")}</div>
          <div className="n">+₹{res.total}</div>
          <small>{res.best.name} · ₹{res.best.price}/q · {UPDATED} · DEMO DATA</small>
          <button className="chip" onClick={() => run({ offer: res.rows.length && Math.round(res.best.net - res.perQ), qty: Math.round(res.total / Math.max(res.perQ, 1)) || 1 })} aria-label="Replay voice">🔊</button>
        </div>
      )}
      <div className="row">{chips.map(([a, b]) => <button key={a} className="chip" onClick={() => handle(b)}>{a}</button>)}</div>
      {kp && (
        <div className="row">
          <input inputMode="numeric" placeholder="₹/q" value={f.o} onChange={e => setF({ ...f, o: e.target.value })} aria-label="Offer per quintal" />
          <input inputMode="numeric" placeholder="quintal" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} aria-label="Quintals" />
          <button onClick={() => +f.o && +f.q && run({ offer: +f.o, qty: +f.q })}>OK</button>
        </div>
      )}
      <div className="row">
        <button className="chip" onClick={() => say(l === "mr" ? "आज पिंपळगावमध्ये भाव १५० ने वाढला आहे." : "आज पिंपलगाँव में भाव १५० बढ़ा है.", l)}>☀ Morning note</button>
        <button className="chip" disabled={!alertAt} onClick={() => say(l === "mr" ? `भाव ${alertAt} च्या वर गेला आहे!` : `भाव ${alertAt} के ऊपर गया है!`, l)}>
          {alertAt ? `Simulate rise ≥ ${alertAt}` : "Set alert by voice"}
        </button>
      </div>
      <details>
        <summary>How we calculated this</summary>
        {res ? res.rows.map(r => <div key={r.name}>{r.name}: {r.price} − {r.km}×{RATE_PER_KM} = <b>{r.net}</b></div>)
          : <div>Net price = mandi price − distance km × ₹{RATE_PER_KM}. Prices change during the day.</div>}
      </details>
      <details>
        <summary>Impact so far</summary>
        <div>Checks: {imp.n} · Red verdicts: {imp.red} · Extra rupees identified: ₹{imp.extra}</div>
      </details>
      <p className="tag">DEMO DATA · suggestions only, not guarantees</p>
    </main>
  );
}
