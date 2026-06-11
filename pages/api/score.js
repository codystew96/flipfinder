// /api/score — sends a listing to the AI and returns a flip score.
// If anything fails, it explains WHY in plain English instead of a vague error.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Wrong request type." });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      ok: false,
      error:
        "No Anthropic key is saved in Vercel. Go to the Setup tab and run Check my setup for the fix.",
    });
  }

  const text = (req.body && req.body.text ? String(req.body.text) : "").slice(0, 2000).trim();
  if (!text) {
    return res
      .status(200)
      .json({ ok: false, error: "Type or paste a listing first (item, condition, and price)." });
  }

  const prompt = `You are an expert reseller who flips items for profit in the USA (Florida area). Analyze this listing and respond with ONLY a JSON object, no other text, no markdown fences:

{"grade":"A" | "B" | "C" | "D" | "F","verdict":"BUY" | "MAYBE" | "PASS","resale_low":number,"resale_high":number,"max_offer":number,"best_place_to_sell":"short text","reasoning":"2-4 plain sentences explaining the call, mentioning what this item typically resells for and anything to check before buying"}

Rules: resale_low/resale_high are realistic used resale prices in dollars. max_offer is the most a flipper should pay and still profit after fees and effort. Grade A = exceptional profit margin, F = money loser. Be honest — most listings are C or worse.

Listing: ${text}`;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 600,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      const errMsg = body?.error?.message || "";
      let plain;
      if (r.status === 401) {
        plain =
          "Your Anthropic key was rejected — it was likely deleted or disabled. Make a fresh key at console.anthropic.com, update it in Vercel, and redeploy. The Setup tab can confirm when it's fixed.";
      } else if (r.status === 400 && /credit|billing/i.test(errMsg)) {
        plain =
          "Your Anthropic account is out of credits. Add credits at console.anthropic.com > Billing.";
      } else if (r.status === 429) {
        plain = "Scoring too fast — wait a few seconds and try again.";
      } else if (r.status === 529) {
        plain = "Anthropic's servers are overloaded right now. Try again in a minute.";
      } else {
        plain =
          "Anthropic said: " + (errMsg || "error " + r.status) + ". Run Check my setup on the Setup tab.";
      }
      return res.status(200).json({ ok: false, error: plain });
    }

    const data = await r.json();
    const raw = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .replace(/```json|```/g, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return res.status(200).json({
        ok: false,
        error: "The AI answered in an unexpected format. Hit Score again — this is rare and a retry usually fixes it.",
      });
    }

    return res.status(200).json({ ok: true, result: parsed });
  } catch (e) {
    return res.status(200).json({
      ok: false,
      error: "Couldn't reach Anthropic's servers. Usually temporary — try again in a minute.",
    });
  }
}
