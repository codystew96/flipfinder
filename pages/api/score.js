// This runs on the SERVER. It calls Anthropic's API using YOUR secret key,
// which is kept safe in an environment variable (never exposed to visitors).

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST" });
  }

  const { listing } = req.body || {};
  if (!listing) {
    return res.status(400).json({ error: "No listing text provided" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is missing the API key. Add ANTHROPIC_API_KEY in Vercel settings." });
  }

  const systemPrompt = `You are a reseller expert who knows eBay sold prices well. Return ONLY valid JSON, no markdown, no backticks.
{"score":<0-100>,"grade":"<A/B/C/D>","verdict":"<5-7 words>","askPrice":<number or null>,"estResale":<number>,"estProfit":<after eBay fees>,"roi":<integer>,"demandLevel":"<High/Medium/Low>","daysToSell":"<like 3-7>","reasoning":"<2-3 plain sentences>","negotiateTo":<number or null>,"watchOut":"<concern or null>","bestPlatform":"<eBay/Facebook Local/OfferUp>"}`;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: `Analyze flip potential: ${listing}` }],
      }),
    });

    const data = await r.json();
    const text = data?.content?.find((c) => c.type === "text")?.text || "";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    return res.status(200).json(parsed);
  } catch (e) {
    return res.status(200).json({ error: true, detail: String(e) });
  }
}
