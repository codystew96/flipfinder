// /api/ebay — searches eBay's official Browse API for fresh, low-priced listings.
// eBay built this system FOR apps like this one, so it will not block us.

let tokenCache = { token: null, expires: 0 };

async function getToken() {
  const id = process.env.EBAY_CLIENT_ID;
  const secret = process.env.EBAY_CLIENT_SECRET;
  if (!id || !secret) {
    const err = new Error("NO_KEYS");
    err.code = "NO_KEYS";
    throw err;
  }
  if (tokenCache.token && Date.now() < tokenCache.expires) {
    return tokenCache.token;
  }
  const auth = Buffer.from(id + ":" + secret).toString("base64");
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
  if (!r.ok) {
    const err = new Error("BAD_KEYS");
    err.code = "BAD_KEYS";
    throw err;
  }
  const data = await r.json();
  tokenCache = {
    token: data.access_token,
    // refresh 5 minutes before it actually expires
    expires: Date.now() + (data.expires_in - 300) * 1000,
  };
  return tokenCache.token;
}

export default async function handler(req, res) {
  const q = (req.query.q || "").toString().slice(0, 120).trim();
  const max = Math.max(1, Math.min(10000, parseInt(req.query.max, 10) || 300));

  if (!q) {
    return res
      .status(200)
      .json({ ok: false, error: "Type what you're hunting for first (like: dewalt drill)." });
  }

  let token;
  try {
    token = await getToken();
  } catch (e) {
    if (e.code === "NO_KEYS") {
      return res.status(200).json({
        ok: false,
        error:
          "The eBay scanner isn't set up yet. Get free keys at developer.ebay.com, add EBAY_CLIENT_ID and EBAY_CLIENT_SECRET in Vercel, and redeploy. The README walks you through it.",
      });
    }
    return res.status(200).json({
      ok: false,
      error:
        "eBay rejected your keys. Make sure you copied the PRODUCTION Client ID and Client Secret (not Sandbox), update them in Vercel, and redeploy.",
    });
  }

  try {
    const params = new URLSearchParams({
      q,
      limit: "50",
      sort: "newlyListed",
      filter: `price:[1..${max}],priceCurrency:USD`,
    });
    const r = await fetch(
      "https://api.ebay.com/buy/browse/v1/item_summary/search?" + params.toString(),
      {
        headers: {
          Authorization: "Bearer " + token,
          "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
        },
      }
    );

    if (!r.ok) {
      return res.status(200).json({
        ok: false,
        error:
          "eBay's search came back with an error (" +
          r.status +
          "). Try again in a minute — if it keeps happening, run Check my setup on the Setup tab.",
      });
    }

    const data = await r.json();
    const items = (data.itemSummaries || []).map((it) => ({
      id: it.itemId,
      title: it.title,
      price: it.price ? Number(it.price.value) : null,
      condition: it.condition || "",
      image:
        (it.thumbnailImages && it.thumbnailImages[0] && it.thumbnailImages[0].imageUrl) ||
        (it.image && it.image.imageUrl) ||
        null,
      url: it.itemWebUrl,
      location: it.itemLocation
        ? [it.itemLocation.city, it.itemLocation.stateOrProvince].filter(Boolean).join(", ")
        : "",
      buyingOptions: it.buyingOptions || [],
    }));

    return res.status(200).json({ ok: true, items, total: data.total || items.length });
  } catch (e) {
    return res.status(200).json({
      ok: false,
      error: "Couldn't reach eBay's servers. Usually temporary — try the search again.",
    });
  }
}
