// /api/health — checks the whole setup and explains any problem in plain English.

export default async function handler(req, res) {
  const checks = [];

  // ---- Check 1: Anthropic key exists ----
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!anthropicKey) {
    checks.push({
      name: "Anthropic key saved in Vercel",
      ok: false,
      message:
        "No key found. In Vercel go to Settings > Environments > Production and add ANTHROPIC_API_KEY (all caps, underscores). Then redeploy once.",
    });
  } else if (!anthropicKey.startsWith("sk-ant-")) {
    checks.push({
      name: "Anthropic key saved in Vercel",
      ok: false,
      message:
        "A key is saved, but it doesn't start with sk-ant- so it looks like the wrong thing was pasted. Re-copy the key from console.anthropic.com and paste it again, then redeploy.",
    });
  } else {
    checks.push({
      name: "Anthropic key saved in Vercel",
      ok: true,
      message: "Key is saved and looks right (starts with sk-ant-).",
    });

    // ---- Check 2: key actually works ----
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 5,
          messages: [{ role: "user", content: "Say OK" }],
        }),
      });

      if (r.ok) {
        checks.push({
          name: "AI scoring is working",
          ok: true,
          message: "The key works and the AI answered. Score a deal is ready to use.",
        });
      } else {
        const body = await r.json().catch(() => ({}));
        const errType = body?.error?.type || "";
        const errMsg = body?.error?.message || "";
        let plain;
        if (r.status === 401) {
          plain =
            "The key was rejected. It was probably deleted or disabled (this happens automatically if a key gets exposed). Make a fresh key at console.anthropic.com > API Keys, paste it into Vercel, and redeploy.";
        } else if (
          r.status === 400 &&
          /credit|billing/i.test(errMsg)
        ) {
          plain =
            "The key is fine but your Anthropic account has no usable credits. Go to console.anthropic.com > Billing and add credits.";
        } else if (r.status === 429) {
          plain =
            "Too many requests at once. Wait a minute and run this check again.";
        } else {
          plain =
            "Anthropic said: " +
            (errMsg || errType || "unknown error " + r.status) +
            ". Send a screenshot of this to Claude and it can tell you the fix.";
        }
        checks.push({ name: "AI scoring is working", ok: false, message: plain });
      }
    } catch (e) {
      checks.push({
        name: "AI scoring is working",
        ok: false,
        message:
          "Couldn't reach Anthropic's servers at all. This is usually temporary — wait a minute and run the check again.",
      });
    }
  }

  // ---- Check 3: eBay keys exist ----
  const ebayId = process.env.EBAY_CLIENT_ID;
  const ebaySecret = process.env.EBAY_CLIENT_SECRET;
  if (!ebayId || !ebaySecret) {
    checks.push({
      name: "eBay scanner keys saved in Vercel",
      ok: false,
      message:
        "Not set up yet (this is optional — Score a deal works without it). To turn on the eBay scanner: get free keys at developer.ebay.com, then add EBAY_CLIENT_ID and EBAY_CLIENT_SECRET in Vercel and redeploy. The README has the step-by-step.",
    });
  } else {
    checks.push({
      name: "eBay scanner keys saved in Vercel",
      ok: true,
      message: "Both eBay keys are saved.",
    });

    // ---- Check 4: eBay keys actually work ----
    try {
      const auth = Buffer.from(ebayId + ":" + ebaySecret).toString("base64");
      const r = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: "Basic " + auth,
        },
        body:
          "grant_type=client_credentials&scope=" +
          encodeURIComponent("https://api.ebay.com/oauth/api_scope"),
      });
      if (r.ok) {
        checks.push({
          name: "eBay scanner is working",
          ok: true,
          message: "eBay accepted the keys. The Scan tab is ready to use.",
        });
      } else {
        checks.push({
          name: "eBay scanner is working",
          ok: false,
          message:
            "eBay rejected the keys. Double-check you copied the Client ID and Client Secret from the PRODUCTION keyset (not Sandbox) at developer.ebay.com, paste them again in Vercel, and redeploy.",
        });
      }
    } catch (e) {
      checks.push({
        name: "eBay scanner is working",
        ok: false,
        message:
          "Couldn't reach eBay's servers. Usually temporary — run the check again in a minute.",
      });
    }
  }

  res.status(200).json({ checks });
}
