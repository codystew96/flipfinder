import { useState, useEffect } from "react";
import Head from "next/head";

const GRADE_COLORS = {
  A: "#3DD68C",
  B: "#9BE05A",
  C: "#FFC857",
  D: "#FF9447",
  F: "#FF5D5D",
};

export default function Home() {
  const [tab, setTab] = useState("scan");

  // Scan tab state
  const [query, setQuery] = useState("");
  const [maxPrice, setMaxPrice] = useState(300);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState("");
  const [items, setItems] = useState([]);
  const [scanned, setScanned] = useState(false);

  // Score tab state
  const [scoreText, setScoreText] = useState("");
  const [scoreLoading, setScoreLoading] = useState(false);
  const [scoreError, setScoreError] = useState("");
  const [scoreResult, setScoreResult] = useState(null);

  // Saved deals
  const [saved, setSaved] = useState([]);

  // Setup tab
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthChecks, setHealthChecks] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ff_saved");
      if (raw) setSaved(JSON.parse(raw));
      const q = localStorage.getItem("ff_query");
      if (q) setQuery(q);
      const m = localStorage.getItem("ff_max");
      if (m) setMaxPrice(parseInt(m, 10) || 300);
    } catch (e) {}
  }, []);

  function persistSaved(next) {
    setSaved(next);
    try {
      localStorage.setItem("ff_saved", JSON.stringify(next));
    } catch (e) {}
  }

  async function runScan() {
    setScanLoading(true);
    setScanError("");
    setScanned(true);
    setItems([]);
    try {
      localStorage.setItem("ff_query", query);
      localStorage.setItem("ff_max", String(maxPrice));
    } catch (e) {}
    try {
      const r = await fetch(
        "/api/ebay?q=" + encodeURIComponent(query) + "&max=" + maxPrice
      );
      const data = await r.json();
      if (!data.ok) {
        setScanError(data.error || "Something went wrong.");
      } else {
        setItems(data.items);
      }
    } catch (e) {
      setScanError("Couldn't reach the app's own server. Refresh the page and try again.");
    }
    setScanLoading(false);
  }

  async function runScore(text) {
    const t = text || scoreText;
    if (!t.trim()) {
      setScoreError("Type or paste a listing first (item, condition, and price).");
      return;
    }
    setTab("score");
    setScoreText(t);
    setScoreLoading(true);
    setScoreError("");
    setScoreResult(null);
    try {
      const r = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t }),
      });
      const data = await r.json();
      if (!data.ok) {
        setScoreError(data.error || "Something went wrong.");
      } else {
        setScoreResult(data.result);
      }
    } catch (e) {
      setScoreError("Couldn't reach the app's own server. Refresh the page and try again.");
    }
    setScoreLoading(false);
  }

  function saveItem(it) {
    if (saved.find((s) => s.id === it.id)) return;
    persistSaved([
      {
        id: it.id,
        title: it.title,
        askPrice: it.price,
        url: it.url || "",
        status: "watching",
        paid: null,
        soldFor: null,
        addedAt: Date.now(),
      },
      ...saved,
    ]);
  }

  function saveManual() {
    const title = scoreText.trim().slice(0, 140);
    if (!title) return;
    persistSaved([
      {
        id: "manual-" + Date.now(),
        title,
        askPrice: null,
        url: "",
        status: "watching",
        paid: null,
        soldFor: null,
        addedAt: Date.now(),
      },
      ...saved,
    ]);
    setTab("saved");
  }

  function updateDeal(id, patch) {
    persistSaved(saved.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function removeDeal(id) {
    persistSaved(saved.filter((d) => d.id !== id));
  }

  async function runHealth() {
    setHealthLoading(true);
    setHealthChecks(null);
    try {
      const r = await fetch("/api/health");
      const data = await r.json();
      setHealthChecks(data.checks || []);
    } catch (e) {
      setHealthChecks([
        {
          name: "Reaching the app's server",
          ok: false,
          message: "Couldn't run the check. Refresh the page and try again.",
        },
      ]);
    }
    setHealthLoading(false);
  }

  const totalProfit = saved
    .filter((d) => d.status === "sold" && d.paid != null && d.soldFor != null)
    .reduce((sum, d) => sum + (d.soldFor - d.paid), 0);

  return (
    <>
      <Head>
        <title>FlipFinder</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#14181D" />
      </Head>

      <div className="wrap">
        <header>
          <div className="logo">
            <span className="logoMark">FF</span>
            <div>
              <div className="logoName">FlipFinder</div>
              <div className="logoSub">Buy low. Sell smart.</div>
            </div>
          </div>
        </header>

        <nav className="tabs" role="tablist">
          {[
            ["scan", "Scan"],
            ["score", "Score"],
            ["saved", "Saved"],
            ["setup", "Setup"],
          ].map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              className={"tab" + (tab === key ? " active" : "")}
              onClick={() => setTab(key)}
            >
              {label}
              {key === "saved" && saved.length > 0 ? (
                <span className="badge">{saved.length}</span>
              ) : null}
            </button>
          ))}
        </nav>

        {/* ============ SCAN TAB ============ */}
        {tab === "scan" && (
          <section>
            <p className="hint">
              Searches eBay&apos;s newest listings under your max price. Spot something cheap,
              hit Score it to see if it&apos;s a flip.
            </p>
            <label className="label" htmlFor="q">What are you hunting?</label>
            <input
              id="q"
              className="input"
              placeholder="dewalt drill, stihl chainsaw, honda generator..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runScan()}
            />
            <label className="label" htmlFor="max">
              Max price: <strong>${maxPrice}</strong>
            </label>
            <input
              id="max"
              type="range"
              min="25"
              max="2000"
              step="25"
              value={maxPrice}
              onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
              className="slider"
            />
            <button className="primary" onClick={runScan} disabled={scanLoading}>
              {scanLoading ? "Scanning eBay..." : "Scan newest listings"}
            </button>

            {scanError && <div className="errorBox">{scanError}</div>}

            {!scanError && scanned && !scanLoading && items.length === 0 && (
              <div className="hint" style={{ marginTop: 16 }}>
                No listings matched. Try a broader search term or raise the max price.
              </div>
            )}

            <div className="results">
              {items.map((it) => (
                <div className="card" key={it.id}>
                  {it.image && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={it.image} alt="" className="thumb" />
                  )}
                  <div className="cardBody">
                    <div className="cardTitle">{it.title}</div>
                    <div className="cardMeta">
                      <span className="price">${it.price}</span>
                      {it.condition && <span>{it.condition}</span>}
                      {it.location && <span>{it.location}</span>}
                    </div>
                    <div className="cardActions">
                      <button
                        className="small"
                        onClick={() =>
                          runScore(`${it.title} — condition: ${it.condition || "unknown"} — asking $${it.price}`)
                        }
                      >
                        Score it
                      </button>
                      <button className="small ghost" onClick={() => saveItem(it)}>
                        {saved.find((s) => s.id === it.id) ? "Saved" : "Save"}
                      </button>
                      {it.url && (
                        <a className="small ghost link" href={it.url} target="_blank" rel="noreferrer">
                          View on eBay
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ============ SCORE TAB ============ */}
        {tab === "score" && (
          <section>
            <p className="hint">
              Works on anything, anywhere — Facebook Marketplace, OfferUp, Craigslist, yard
              sales. Type the item, condition, and asking price.
            </p>
            <label className="label" htmlFor="scoreText">The listing</label>
            <textarea
              id="scoreText"
              className="input area"
              rows={4}
              placeholder={"ego 56v mower, runs good, battery and charger included, $180"}
              value={scoreText}
              onChange={(e) => setScoreText(e.target.value)}
            />
            <button className="primary" onClick={() => runScore()} disabled={scoreLoading}>
              {scoreLoading ? "Thinking..." : "Score this deal"}
            </button>

            {scoreError && <div className="errorBox">{scoreError}</div>}

            {scoreResult && (
              <div className="scoreCard">
                <div
                  className="grade"
                  style={{ borderColor: GRADE_COLORS[scoreResult.grade] || "#8A97A6", color: GRADE_COLORS[scoreResult.grade] || "#8A97A6" }}
                >
                  {scoreResult.grade}
                </div>
                <div className="scoreBody">
                  <div className={"verdict " + (scoreResult.verdict || "").toLowerCase()}>
                    {scoreResult.verdict}
                  </div>
                  <div className="numbers">
                    <div>
                      <div className="numLabel">Resells for</div>
                      <div className="numValue">
                        ${scoreResult.resale_low}–${scoreResult.resale_high}
                      </div>
                    </div>
                    <div>
                      <div className="numLabel">Max offer</div>
                      <div className="numValue">${scoreResult.max_offer}</div>
                    </div>
                  </div>
                  <p className="reasoning">{scoreResult.reasoning}</p>
                  {scoreResult.best_place_to_sell && (
                    <p className="reasoning">
                      <strong>Sell it on:</strong> {scoreResult.best_place_to_sell}
                    </p>
                  )}
                  <button className="small ghost" onClick={saveManual}>
                    Save this deal
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ============ SAVED TAB ============ */}
        {tab === "saved" && (
          <section>
            <div className="profitBar">
              <span>Real profit from sold flips</span>
              <strong style={{ color: totalProfit >= 0 ? "#3DD68C" : "#FF5D5D" }}>
                {totalProfit >= 0 ? "+" : "−"}${Math.abs(totalProfit)}
              </strong>
            </div>
            {saved.length === 0 && (
              <p className="hint">
                Nothing saved yet. Save deals from the Scan tab or after scoring one.
              </p>
            )}
            {saved.map((d) => (
              <div className="card col" key={d.id}>
                <div className="cardTitle">{d.title}</div>
                <div className="cardMeta">
                  {d.askPrice != null && <span>Asking ${d.askPrice}</span>}
                  {d.paid != null && <span>Paid ${d.paid}</span>}
                  {d.soldFor != null && (
                    <span style={{ color: "#3DD68C" }}>
                      Sold ${d.soldFor} ({d.soldFor - d.paid >= 0 ? "+" : "−"}$
                      {Math.abs(d.soldFor - (d.paid || 0))})
                    </span>
                  )}
                </div>
                <div className="cardActions">
                  {["watching", "bought", "sold"].map((s) => (
                    <button
                      key={s}
                      className={"small status" + (d.status === s ? " on" : "")}
                      onClick={() => {
                        if (s === "bought" && d.paid == null) {
                          const v = prompt("What did you pay? (just the number)");
                          const n = parseFloat(v);
                          if (!isNaN(n)) updateDeal(d.id, { status: s, paid: n });
                        } else if (s === "sold" && d.soldFor == null) {
                          const v = prompt("What did it sell for? (just the number)");
                          const n = parseFloat(v);
                          if (!isNaN(n)) updateDeal(d.id, { status: s, soldFor: n });
                        } else {
                          updateDeal(d.id, { status: s });
                        }
                      }}
                    >
                      {s === "watching" ? "Watching" : s === "bought" ? "Bought" : "Sold"}
                    </button>
                  ))}
                  <button className="small ghost danger" onClick={() => removeDeal(d.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* ============ SETUP TAB ============ */}
        {tab === "setup" && (
          <section>
            <p className="hint">
              If anything in the app isn&apos;t working, run this. It tests every piece and
              tells you exactly what to fix — no guessing, no F12.
            </p>
            <button className="primary" onClick={runHealth} disabled={healthLoading}>
              {healthLoading ? "Checking everything..." : "Check my setup"}
            </button>
            {healthChecks && (
              <div className="results">
                {healthChecks.map((c, i) => (
                  <div className={"card col check " + (c.ok ? "good" : "bad")} key={i}>
                    <div className="cardTitle">
                      {c.ok ? "✓ " : "✕ "}
                      {c.name}
                    </div>
                    <p className="reasoning">{c.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <footer>
          <span>FlipFinder v2 — your tool, your data, saved on this device.</span>
        </footer>
      </div>

      <style jsx global>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        html,
        body {
          background: #14181d;
          color: #edf1f5;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica,
            Arial, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .wrap {
          max-width: 680px;
          margin: 0 auto;
          padding: 16px 16px 60px;
        }
        header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 0 16px;
        }
        .logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .logoMark {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          background: #ff7a1a;
          color: #14181d;
          font-weight: 900;
          font-size: 18px;
          letter-spacing: 1px;
          border-radius: 8px;
          transform: rotate(-4deg);
        }
        .logoName {
          font-weight: 800;
          font-size: 20px;
          letter-spacing: 0.5px;
        }
        .logoSub {
          font-size: 12px;
          color: #8a97a6;
          text-transform: uppercase;
          letter-spacing: 1.5px;
        }
        .tabs {
          display: flex;
          gap: 6px;
          background: #1d232b;
          border-radius: 10px;
          padding: 5px;
          margin-bottom: 18px;
        }
        .tab {
          flex: 1;
          background: transparent;
          border: 0;
          color: #8a97a6;
          font-weight: 700;
          font-size: 14px;
          padding: 10px 4px;
          border-radius: 7px;
          cursor: pointer;
        }
        .tab.active {
          background: #ff7a1a;
          color: #14181d;
        }
        .tab:focus-visible {
          outline: 2px solid #ff7a1a;
          outline-offset: 2px;
        }
        .badge {
          margin-left: 5px;
          font-size: 11px;
          background: #14181d;
          color: #ff7a1a;
          border-radius: 10px;
          padding: 1px 7px;
        }
        .hint {
          color: #8a97a6;
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 14px;
        }
        .label {
          display: block;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #8a97a6;
          margin: 14px 0 6px;
        }
        .input {
          width: 100%;
          background: #1d232b;
          border: 1px solid #2c3640;
          color: #edf1f5;
          font-size: 16px;
          padding: 13px 14px;
          border-radius: 9px;
        }
        .input:focus {
          outline: none;
          border-color: #ff7a1a;
        }
        .area {
          resize: vertical;
          font-family: inherit;
        }
        .slider {
          width: 100%;
          accent-color: #ff7a1a;
          margin: 6px 0 4px;
        }
        .primary {
          width: 100%;
          margin-top: 16px;
          background: #ff7a1a;
          color: #14181d;
          font-weight: 800;
          font-size: 16px;
          border: 0;
          padding: 14px;
          border-radius: 9px;
          cursor: pointer;
        }
        .primary:disabled {
          opacity: 0.6;
          cursor: wait;
        }
        .errorBox {
          margin-top: 14px;
          background: #2a1d1d;
          border: 1px solid #ff5d5d;
          color: #ffb1b1;
          border-radius: 9px;
          padding: 13px 14px;
          font-size: 14px;
          line-height: 1.5;
        }
        .results {
          margin-top: 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .card {
          background: #1d232b;
          border: 1px solid #2c3640;
          border-radius: 10px;
          padding: 12px;
          display: flex;
          gap: 12px;
        }
        .card.col {
          flex-direction: column;
          gap: 8px;
        }
        .check.good {
          border-color: #3dd68c;
        }
        .check.bad {
          border-color: #ff5d5d;
        }
        .thumb {
          width: 72px;
          height: 72px;
          object-fit: cover;
          border-radius: 7px;
          background: #14181d;
          flex-shrink: 0;
        }
        .cardBody {
          flex: 1;
          min-width: 0;
        }
        .cardTitle {
          font-weight: 700;
          font-size: 14px;
          line-height: 1.35;
          margin-bottom: 6px;
        }
        .cardMeta {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 13px;
          color: #8a97a6;
          margin-bottom: 8px;
        }
        .price {
          color: #ff7a1a;
          font-weight: 800;
        }
        .cardActions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .small {
          background: #ff7a1a;
          color: #14181d;
          border: 0;
          font-weight: 700;
          font-size: 13px;
          padding: 8px 12px;
          border-radius: 7px;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
        }
        .small.ghost {
          background: transparent;
          border: 1px solid #2c3640;
          color: #8a97a6;
        }
        .small.ghost.danger {
          border-color: #5a2a2a;
          color: #ff8a8a;
        }
        .small.status {
          background: transparent;
          border: 1px solid #2c3640;
          color: #8a97a6;
        }
        .small.status.on {
          background: #2c3640;
          color: #edf1f5;
          border-color: #ff7a1a;
        }
        .scoreCard {
          margin-top: 18px;
          background: #1d232b;
          border: 1px solid #2c3640;
          border-radius: 12px;
          padding: 16px;
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }
        .grade {
          width: 76px;
          height: 76px;
          flex-shrink: 0;
          border: 4px solid;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 42px;
          font-weight: 900;
          transform: rotate(-4deg);
        }
        .scoreBody {
          flex: 1;
        }
        .verdict {
          font-weight: 900;
          letter-spacing: 2px;
          font-size: 15px;
          margin-bottom: 10px;
        }
        .verdict.buy {
          color: #3dd68c;
        }
        .verdict.maybe {
          color: #ffc857;
        }
        .verdict.pass {
          color: #ff5d5d;
        }
        .numbers {
          display: flex;
          gap: 24px;
          margin-bottom: 10px;
        }
        .numLabel {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #8a97a6;
        }
        .numValue {
          font-size: 19px;
          font-weight: 800;
          color: #edf1f5;
        }
        .reasoning {
          font-size: 14px;
          line-height: 1.55;
          color: #c4cdd6;
          margin-bottom: 10px;
        }
        .profitBar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #1d232b;
          border: 1px solid #2c3640;
          border-radius: 10px;
          padding: 12px 14px;
          margin-bottom: 14px;
          font-size: 14px;
          color: #8a97a6;
        }
        .profitBar strong {
          font-size: 18px;
        }
        footer {
          margin-top: 40px;
          text-align: center;
          font-size: 12px;
          color: #4d5965;
        }
        a.link {
          line-height: 1.5;
        }
        @media (prefers-reduced-motion: reduce) {
          * {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </>
  );
}
