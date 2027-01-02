// node build.mjs <klasör>  : in/*.txt + dict-en.json + dict-es.json -> out/texts__ID.json, out/bodies__ID.json, out/dict-XX.json
import fs from "fs"; import path from "path";
const dir = process.argv[2] || "."; const R = /[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu;
const hiz = m => m.lang === "en" ? 130 : /^A1/.test(m.level) ? 50 : 70; // dakikada kelime
const norm = s => s.replace(/[’‘]/g, "'").toLowerCase();
const toks = s => (norm(s).match(R) || []);
const load = l => { try { const j = JSON.parse(fs.readFileSync(path.join(dir, `dict-${l}.json`), "utf8")); return Object.assign(Object.create(null), j.w); } catch { return Object.create(null); } };
const dicts = { en: load("en"), es: load("es") }; let bad = 0; const TOP = { en: 0, es: 0 }; fs.mkdirSync(path.join(dir, "out"), { recursive: true });
const ARTS = "fireworks grass cave clock bus donkey space game robot sea film city forest cafe computer castle home travel music lab".split(" ");
const KINDS = "gundem oyku dil bilim teknoloji tuhaf kultur gelenek yasam".split(" ");
for (const f of fs.readdirSync(path.join(dir, "in")).filter(f => f.endsWith(".txt")).sort()) {
  const raw = fs.readFileSync(path.join(dir, "in", f), "utf8").replace(/\r/g, ""); const cut = raw.indexOf("\n===\n");
  const err = m => { bad++; console.log(`HATA ${f}: ${m}`); };
  if (cut < 0) { err("=== satırı yok"); continue; }
  const m = {}; for (const l of raw.slice(0, cut).split("\n")) { const i = l.indexOf(":"); if (i > 0) m[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  for (const k of ["id", "lang", "level", "date", "order", "kind", "img", "title", "titleTr", "teaser", "source", "mode"]) if (!m[k]) err(`${k} eksik`);
  m.art ||= "city"; if (!ARTS.includes(m.art)) err("art geçersiz: " + m.art); if (!/^\d{3,12}$/.test(m.img || "")) err("img Pexels numarası olmalı"); if (!KINDS.includes(m.kind)) err("kind geçersiz: " + m.kind);
  if (!/^\d{4}-\d\d-\d\d-(en|es)-\d$/.test(m.id) || !m.id.startsWith(m.date + "-" + m.lang)) err("id geçersiz");
  if (m.url && !m.url.startsWith("https://")) err("url https değil");
  if (!["original", "adapted", "traditional"].includes(m.mode)) err("mode geçersiz");
  const D = dicts[m.lang] || {}; const names = new Set((m.names || "").split(",").flatMap(toks)); const d = {}, auto = {}, miss = new Map();
  const paras = [[]]; let cur = null; const sents = [];
  const add = (s, t, w) => { const o = { s, t }; const g = Object.create(null), ph = []; for (const e of (w || "").split(";").map(x => x.trim()).filter(Boolean)) { const i = e.indexOf("="); if (i < 1) { err("W hatalı: " + e); continue; } const k = norm(e.slice(0, i).trim()), v = e.slice(i + 1).trim(); (toks(k).length > 1 ? ph.push([k, v]) : (g[k] = v)); } sents.push([o, g, ph]); return o; };
  add(m.title, m.titleTr, m.titleW);
  for (const l of raw.slice(cut + 5).split("\n")) {
    if (!l.trim()) { if (paras.at(-1).length) paras.push([]); continue; }
    const k = l.slice(0, 2), v = l.slice(2).trim();
    if (k === "S:") { cur = { s: v }; paras.at(-1).push(cur); } else if (k === "T:") cur.t = v; else if (k === "W:") cur.w = v; else err("satır anlaşılmadı: " + l);
  }
  if (!paras.at(-1).length) paras.pop();
  const P = paras.map(p => p.map(c => { if (!c.t) err("çeviri yok: " + c.s); return add(c.s, c.t, c.w); }));
  let n = 0;
  for (const [o, g, ph] of sents) {
    const T = toks(o.s); n += T.length; const W = {};
    for (const t of new Set(T)) { if (g[t]) { W[t] = g[t]; if (!D[t]) D[t] = g[t]; } else if (names.has(t) || names.has(t.replace(/'s$/, ""))) d[t] = "özel isim"; else if (D[t]) { d[t] = D[t]; if (D[t] && !BASIC(D, t)) auto[t] = D[t]; } else if (!/^\d+$/.test(t)) miss.set(t, o.s); }
    for (const k of Object.keys(g)) if (!T.includes(k)) err(`"${k}" cümlede yok: ${o.s}`);
    const p = []; for (const [k, v] of ph) { const K = toks(k); let hit = 0; for (let i = 0; i + K.length <= T.length; i++) if (K.every((x, j) => x === T[i + j])) { p.push([i, K.length, v]); hit = 1; } if (!hit) err(`kalıp "${k}" cümlede yok: ${o.s}`); }
    if (Object.keys(W).length) o.w = W; if (p.length) o.p = p;
  }
  for (const [t, s] of miss) err(`anlamı yok: ${t}   <- ${s}`);
  const words = n - toks(m.title).length; TOP[m.lang] += words / (hiz(m));
  const meta = { lang: m.lang, level: m.level, date: m.date, order: +m.order, kind: m.kind, art: m.art, img: m.img, imgBy: m.imgBy || "", title: m.title, titleTr: m.titleTr, teaser: m.teaser, words, min: Math.max(1, Math.round(words / (hiz(m)))), source: m.source, url: m.url || "", mode: m.mode };
  if (m.series) { const [a, b] = m.series.split("|").map(x => x.trim()); const [i, t] = b.split("/"); meta.series = { name: a, part: +i, of: +t }; }
  fs.writeFileSync(path.join(dir, "out", `texts__${m.id}.json`), JSON.stringify(meta)); fs.writeFileSync(path.join(dir, "out", `bodies__${m.id}.json`), JSON.stringify({ title: sents[0][0], paras: P.map(s => ({ s })), d }));
  console.log(`${f}: ${words} kelime, ${P.length} paragraf` + (Object.keys(auto).length ? `\n  sözlükten otomatik (bağlama uyuyor mu bak): ${Object.entries(auto).map(([a, b]) => a + "=" + b).join(", ")}` : ""));
}
function BASIC(D, t) { return (D.__basic ||= new Set(D.__b || [])).has(t); }
for (const l of ["en", "es"]) { const w = { ...dicts[l] }; delete w.__basic; fs.writeFileSync(path.join(dir, "out", `dict-${l}.json`), JSON.stringify({ w })); }
console.log(`Toplam okuma: İngilizce ${TOP.en.toFixed(1)} dk, İspanyolca ${TOP.es.toFixed(1)} dk`);
if (process.argv[3] === "gun") for (const l of ["en", "es"]) if (TOP[l] < 10) { bad++; console.log(`HATA ${l}: toplam 10 dakikanın altında, yazı ekle ya da uzat.`); }
console.log(bad ? `\n${bad} HATA var, düzelt ve tekrar çalıştır.` : "\nTAMAM, hata yok."); process.exit(bad ? 1 : 0);
