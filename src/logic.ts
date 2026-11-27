import data from "./mandis.json";
export type Mandi = { name: string; price: number; km: number };
export const MANDIS: Mandi[] = data.mandis;
export const UPDATED = data.updated;
export const RATE_PER_KM = 1.5;

const W: Record<string, number> = { ek:1,don:2,teen:3,char:4,pach:5,saha:6,saat:7,aath:8,nau:9,daha:10,akra:11,bara:12,tera:13,chauda:14,pandhra:15,sola:16,satra:17,athara:18,ekonvis:19,vis:20,tis:30,chalis:40,pannas:50,saath:60,sattar:70,ashi:80,nabbe:90 };
const H = new Set(["she", "shey", "sho", "sau"]);
const K = new Set(["hajar", "hazar", "hajaar"]);
const Q = /^(kw?intal|quintal|qtl|क्विंटल)/;

export function norm(s: string) {
  return s.toLowerCase()
    .replace(/[०-९]/g, d => String(d.charCodeAt(0) - 2406))
    .replace(/(\d),(\d)/g, "$1$2")
    .replace(/[^a-z0-9\u0900-\u097F]+/g, " ").trim();
}

export function nums(s: string) {
  const t = norm(s).split(" ").filter(Boolean);
  const out: { v: number; next: string }[] = [];
  for (let i = 0; i < t.length; i++) {
    let v: number | undefined;
    let n = 1;
    if (/^\d+$/.test(t[i])) v = +t[i]; else if (t[i] in W) v = W[t[i]];
    if (v === undefined) continue;
    if (H.has(t[i + 1])) { v *= 100; n = 2; } else if (K.has(t[i + 1])) { v *= 1000; n = 2; }
    out.push({ v, next: t[i + n] ?? "" });
    i += n - 1;
  }
  return out;
}

export function extract(s: string) {
  const n = nums(s);
  const qn = n.find(x => Q.test(x.next));
  const on = n.find(x => x !== qn && x.v >= 100);
  const qb = qn ?? n.find(x => x !== on && x.v > 0 && x.v <= 500);
  return { qty: qb?.v, offer: on?.v };
}

export function compare(offer: number, qty: number, m: Mandi[] = MANDIS) {
  const rows = m.map(x => ({ ...x, net: x.price - x.km * RATE_PER_KM }));
  const best = rows.reduce((a, b) => (b.net > a.net ? b : a));
  const perQ = best.net - offer;
  const verdict: "green" | "amber" | "red" =
    offer >= best.net - 50 ? "green" : offer >= best.net * 0.95 ? "amber" : "red";
  return { rows, best, perQ, total: Math.max(0, Math.round(perQ * qty)), verdict };
}
