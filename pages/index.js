import { useState, useEffect } from "react";

const CATS = [
  { code: "tls", label: "Tools" },
  { code: "ela", label: "Electronics" },
  { code: "mca", label: "Motorcycles" },
  { code: "lga", label: "Lawn & Garden" },
  { code: "sga", label: "Sporting Goods" },
  { code: "pta", label: "Auto Parts" },
  { code: "bia", label: "Bikes" },
  { code: "hsa", label: "Household" },
  { code: "msa", label: "Instruments" },
  { code: "fua", label: "Furniture" },
];

const EBAY = {
  dewalt: [120, 280], milwaukee: [150, 320], makita: [100, 250], bosch: [80, 200],
  husqvarna: [200, 600], stihl: [150, 500], "zero turn": [500, 2000],
  "riding mower": [300, 1200], chainsaw: [80, 400], blower: [40, 180],
  macbook: [400, 900], iphone: [200, 600], ipad: [150, 400], samsung: [100, 500],
  laptop: [150, 400], ps5: [350, 500], xbox: [200, 350], airpods: [80, 180],
  dyson: [120, 280], guitar: [100, 600], fender: [200, 800], gibson: [400, 1500],
  trek: [200, 700], specialized: [250, 800], kayak: [200, 500],
  "pressure washer": [100, 350], generator: [200, 800], compressor: [100, 400],
  drill: [50, 200], saw: [60, 300], ryobi: [40, 120],
};

function scoreItem(title, price) {
  const t = (title || "").toLowerCase();
  let estResale = price * 1.6;
  for (const [kw, range] of Object.entries(EBAY)) {
    if (t.includes(kw)) { estResale = (range[0] + range[1]) / 2; break; }
  }
  const profit = Math.round(estResale - price);
  const roi = price > 0 ? Math.round((profit / price) * 100) : 0;
  return { estResale: Math.round(estResale), profit, roi, grade: roi >= 80 ? "A" : roi >= 50 ? "B" : roi >= 25 ? "C" : "D" };
}

function timeAgo(d) {
  if (!d) return "recent";
  const m = Math.floor((Date.now() - new Date(d)) / 60000);
  if (isNaN(m)) return "recent";
  return m < 60 ? m + "m ago" : m < 1440 ? Math.floor(m / 60) + "h ago" : Math.floor(m / 1440) + "d ago";
}

const gc = (g) => (g === "A" ? "#2D7A3C" : g === "B" ? "#185FA5" : g === "C" ? "#9A6700" : "#A32D2D");
const gb = (g) => (g === "A" ? "#EAF3DE" : g === "B" ? "#E6F1FB" : g === "C" ? "#FAEEDA" : "#FCEBEB");
const gl = (g) => (g === "A" ? "Hot flip" : g === "B" ? "Good deal" : g === "C" ? "Maybe" : "Pass");

export default function Home() {
  const [tab, setTab] = useState("scan");
  const [city, setCity] = useState("sarasota");
  const [maxPrice, setMaxPrice] = useState(500);
  const [hours, setHours] = useState(168);
  const [activeCats, setActiveCats] = useState(["tls", "ela", "lga", "sga"]);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const [results, setResults] = useState([]);
  const [scanError, setScanError] = useState("");

  const [pasteText, setPasteText] = useState("");
  const [scoring, setScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState(null);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("ff_settings") || "{}");
      if (s.city) setCity(s.city);
      if (s.maxPrice) setMaxPrice(s.maxPrice);
      if (s.activeCats) setActiveCats(s.activeCats);
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("ff_settings", JSON.stringify({ city, maxPrice, activeCats }));
  }, [city, maxPrice, activeCats]);

  const toggleCat = (code) =>
    setActiveCats((p) => (p.includes(code) ? p.filter((c) => c !== code) : [...p, code]));

  async function runScan() {
    if (!activeCats.length) return;
    setScanning(true);
    setResults([]);
    setScanError("");
    const cityClean = city.trim().toLowerCase().replace(/\s+/g, "");
    const cutoff = Date.now() - hours * 3600000;
    let all = [];
    for (const code of activeCats) {
      const lbl = CATS.find((c) => c.code === code)?.label || code;
      setScanMsg("Checking " + lbl + "...");
      try {
        const res = await fetch(`/api/scan?city=${cityClean}&cat=${code}&maxPrice=${maxPrice}`);
        const data = await res.json();
        const items = (data.items || [])
          .filter((i) => i.price && i.price > 0 && i.price <= maxPrice)
          .filter((i) => !i.date || new Date(i.date).getTime() >= cutoff)
          .map((i) => ({ ...i, catLabel: lbl }));
        all = all.concat(items);
      } catch (e) {
        setScanError("Something went wrong reaching the server.");
      }
    }
    const scored = all
      .map((i) => ({ ...i, s: scoreItem(i.title, i.price) }))
      .filter((i) => i.s.profit > 15)
      .sort((a, b) => b.s.roi - a.s.roi);
    setResults(scored);
    if (scored.length === 0 && !scanError) {
      setScanError("No flip deals found right now. Try a wider time range, higher max price, or more categories.");
    }
    setScanMsg("");
    setScanning(false);
  }

  async function scoreWithAI() {
    if (!pasteText.trim()) return;
    setScoring(true);
    setScoreResult(null);
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing: pasteText }),
      });
      const data = await res.json();
      setScoreResult(data);
    } catch {
      setScoreResult({ error: true });
    }
    setScoring(false);
  }

  const S = styles;

  return (
    <div style={S.page}>
      <div style={S.shell}>
        <div style={S.header}>
          <span style={S.logo}>💰 FlipFinder</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.55)" }}>City</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} style={S.cityInput} placeholder="sarasota" />
          </div>
        </div>

        <div style={S.tabs}>
          {[["scan", "Scan Craigslist"], ["score", "Score a deal"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={S.tab(tab === id)}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ padding: 18 }}>
          {tab === "scan" && (
            <>
              <div style={S.row2}>
                <div>
                  <div style={S.lbl}>Listed within</div>
                  <select value={hours} onChange={(e) => setHours(+e.target.value)} style={S.input}>
                    <option value={24}>Last 24 hours</option>
                    <option value={48}>Last 48 hours</option>
                    <option value={168}>Last week</option>
                  </select>
                </div>
                <div>
                  <div style={S.lbl}>Max price: <b>${maxPrice}</b></div>
                  <input type="range" min={50} max={2000} step={50} value={maxPrice}
                    onChange={(e) => setMaxPrice(+e.target.value)} style={{ width: "100%", marginTop: 10 }} />
                </div>
              </div>

              <div style={S.lbl}>Categories</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
                {CATS.map((c) => (
                  <button key={c.code} onClick={() => toggleCat(c.code)} style={S.pill(activeCats.includes(c.code))}>
                    {c.label}
                  </button>
                ))}
              </div>

              <button onClick={runScan} disabled={scanning || !activeCats.length} style={S.bigBtn(scanning || !activeCats.length)}>
                {scanning ? scanMsg || "Scanning..." : "🔍 Search listings"}
              </button>

              {scanError && <div style={S.notice}>{scanError}</div>}

              {!scanning && results.length === 0 && !scanError && (
                <div style={S.empty}>
                  <div style={{ fontSize: 38 }}>📡</div>
                  <div>Pick categories and hit search</div>
                </div>
              )}

              {results.length > 0 && (
                <>
                  <div style={S.sectionLabel}>{results.length} flip deals found</div>
                  {results.slice(0, 40).map((item, i) => (
                    <Card key={i} item={item} S={S} onScore={() => { setPasteText(`${item.title} asking $${item.price}`); setTab("score"); }} />
                  ))}
                </>
              )}
            </>
          )}

          {tab === "score" && (
            <>
              <p style={S.para}>
                See something on <b>Facebook Marketplace, OfferUp, anywhere</b>? Copy the title and price, paste it below.
              </p>
              <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} style={S.textarea}
                placeholder={"Husqvarna 455 Rancher chainsaw runs great $180"} />
              <button onClick={scoreWithAI} disabled={scoring || !pasteText.trim()} style={S.bigBtn(scoring || !pasteText.trim())}>
                {scoring ? "Analyzing..." : "⚡ Score this deal"}
              </button>

              {scoreResult && !scoreResult.error && (
                <div style={{ ...S.card, borderLeft: `3px solid ${gc(scoreResult.grade)}`, marginTop: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <div style={S.gradeRing(scoreResult.grade)}>{scoreResult.grade}</div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600 }}>{scoreResult.verdict}</div>
                      <div style={{ fontSize: 12, color: "#666" }}>Score {scoreResult.score}/100 · Best: {scoreResult.bestPlatform || "eBay"}</div>
                    </div>
                  </div>
                  <div style={S.statStrip}>
                    {[scoreResult.askPrice != null && ["asking", "$" + scoreResult.askPrice], ["resale", "~$" + scoreResult.estResale], ["profit", "+$" + scoreResult.estProfit], ["ROI", scoreResult.roi + "%"]]
                      .filter(Boolean).map(([l, v]) => (
                        <div key={l} style={{ textAlign: "center" }}>
                          <div style={{ fontSize: 15, fontWeight: 600, color: gc(scoreResult.grade) }}>{v}</div>
                          <div style={{ fontSize: 10, color: "#888" }}>{l}</div>
                        </div>
                      ))}
                  </div>
                  {[["Demand", scoreResult.demandLevel], ["Days to sell", scoreResult.daysToSell], scoreResult.negotiateTo != null && ["Offer this much", "$" + scoreResult.negotiateTo]]
                    .filter(Boolean).map(([l, v]) => (
                      <div key={l} style={S.kv}><span style={{ color: "#666" }}>{l}</span><span style={{ fontWeight: 500 }}>{v}</span></div>
                    ))}
                  <p style={{ fontSize: 13, color: "#444", lineHeight: 1.7, marginTop: 10 }}>{scoreResult.reasoning}</p>
                  {scoreResult.watchOut && <div style={S.warn}>⚠️ {scoreResult.watchOut}</div>}
                </div>
              )}
              {scoreResult?.error && <div style={S.notice}>Couldn't score that. Add item name and price, then try again.</div>}
            </>
          )}
        </div>
      </div>
      <p style={S.footer}>FlipFinder · scans public Craigslist feeds · paste-to-score works anywhere</p>
    </div>
  );
}

function Card({ item, S, onScore }) {
  return (
    <div style={S.card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
        <div style={{ fontSize: 14, fontWeight: 500, flex: 1, lineHeight: 1.3 }}>{item.title.slice(0, 80)}</div>
        <div style={{ fontSize: 17, fontWeight: 700, color: "#185FA5", whiteSpace: "nowrap" }}>${item.price?.toLocaleString()}</div>
      </div>
      <div style={{ display: "flex", gap: 8, fontSize: 11, color: "#888", marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span>{item.catLabel}</span><span>·</span><span>{timeAgo(item.date)}</span>
        <span style={{ background: gb(item.s.grade), color: gc(item.s.grade), padding: "2px 8px", borderRadius: 10, fontWeight: 600 }}>{gl(item.s.grade)}</span>
      </div>
      <div style={S.statStrip}>
        {[["asking", "$" + item.price], ["resale", "~$" + item.s.estResale], ["profit", "+$" + item.s.profit], ["ROI", item.s.roi + "%"]].map(([l, v]) => (
          <div key={l} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: gc(item.s.grade) }}>{v}</div>
            <div style={{ fontSize: 10, color: "#888" }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <a href={item.link} target="_blank" rel="noreferrer" style={S.viewBtn}>View listing →</a>
        <button onClick={onScore} style={S.scoreBtn}>AI score it</button>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#f3f4f6", fontFamily: "system-ui, -apple-system, sans-serif", padding: "0 0 40px" },
  shell: { maxWidth: 560, margin: "0 auto", background: "#fff", minHeight: "100vh" },
  header: { background: "#0F2744", padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" },
  logo: { fontSize: 18, fontWeight: 700, color: "#fff" },
  cityInput: { fontSize: 12, background: "rgba(255,255,255,0.12)", border: "none", borderRadius: 20, padding: "5px 12px", color: "#fff", width: 130, outline: "none" },
  tabs: { display: "flex", borderBottom: "1px solid #e5e7eb" },
  tab: (a) => ({ flex: 1, padding: "12px 4px", border: "none", borderBottom: a ? "2px solid #185FA5" : "2px solid transparent", background: "transparent", color: a ? "#185FA5" : "#666", fontSize: 14, fontWeight: a ? 600 : 400, cursor: "pointer" }),
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 },
  lbl: { fontSize: 12, color: "#666", marginBottom: 6 },
  input: { width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 14, background: "#fff" },
  pill: (a) => ({ padding: "6px 13px", borderRadius: 20, fontSize: 12, border: a ? "none" : "1px solid #d1d5db", background: a ? "#185FA5" : "#f9fafb", color: a ? "#fff" : "#555", cursor: "pointer" }),
  bigBtn: (d) => ({ width: "100%", padding: 14, borderRadius: 10, border: "none", background: d ? "#e5e7eb" : "#185FA5", color: d ? "#9ca3af" : "#fff", fontSize: 15, fontWeight: 600, cursor: d ? "default" : "pointer" }),
  sectionLabel: { fontSize: 11, fontWeight: 600, color: "#888", textTransform: "uppercase", letterSpacing: "0.06em", margin: "18px 0 10px" },
  card: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: "14px 16px", marginBottom: 10 },
  statStrip: { display: "flex", justifyContent: "space-around", background: "#f9fafb", borderRadius: 8, padding: "9px 4px", marginBottom: 10 },
  viewBtn: { flex: 1, textAlign: "center", padding: 8, borderRadius: 8, background: "#E6F1FB", color: "#185FA5", fontSize: 12, fontWeight: 600, textDecoration: "none" },
  scoreBtn: { flex: 1, padding: 8, borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", color: "#555", fontSize: 12, cursor: "pointer" },
  empty: { textAlign: "center", padding: "40px 0", color: "#9ca3af", fontSize: 14, display: "flex", flexDirection: "column", gap: 8 },
  notice: { background: "#FAEEDA", color: "#9A6700", borderRadius: 8, padding: "12px 14px", fontSize: 13, marginTop: 14, lineHeight: 1.5 },
  para: { fontSize: 13, color: "#555", marginBottom: 12, lineHeight: 1.6 },
  textarea: { width: "100%", height: 90, padding: 12, borderRadius: 8, border: "1px solid #d1d5db", fontSize: 14, resize: "none", fontFamily: "inherit" },
  gradeRing: (g) => ({ width: 52, height: 52, borderRadius: "50%", border: `3px solid ${gc(g)}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, color: gc(g), flexShrink: 0 }),
  kv: { display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f0f0f0", fontSize: 13 },
  warn: { background: "#FAEEDA", color: "#9A6700", borderRadius: 8, padding: "9px 12px", marginTop: 10, fontSize: 12, lineHeight: 1.5 },
  footer: { textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 16 },
};
