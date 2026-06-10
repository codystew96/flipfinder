// This runs on the SERVER (on Vercel), not in the browser.
// That's the whole trick: the server CAN reach Craigslist, so scanning actually works.

export default async function handler(req, res) {
  const { city = "sarasota", cat = "sss", maxPrice = "1000", query = "" } = req.query;

  // Build the Craigslist RSS feed URL
  let clUrl = `https://${city}.craigslist.org/search/${cat}?format=rss&max_price=${maxPrice}`;
  if (query) {
    clUrl = `https://${city}.craigslist.org/search/sss?format=rss&query=${encodeURIComponent(query)}&max_price=${maxPrice}`;
  }

  try {
    const clRes = await fetch(clUrl, {
      headers: {
        // Pretend to be a normal browser so Craigslist serves the feed
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    if (!clRes.ok) {
      return res.status(200).json({ items: [], error: `Craigslist returned ${clRes.status}` });
    }

    const xml = await clRes.text();
    const items = parseRss(xml);
    res.setHeader("Cache-Control", "s-maxage=60");
    return res.status(200).json({ items });
  } catch (e) {
    return res.status(200).json({ items: [], error: String(e) });
  }
}

// Simple RSS parser - pulls out title, link, date, and price from the feed text
function parseRss(xml) {
  const items = [];
  const blocks = xml.split("<item");
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const title = extract(block, "title");
    const link = extractLink(block);
    const date = extract(block, "dc:date") || extract(block, "pubDate");
    const desc = extract(block, "description");
    const priceMatch = (title + " " + desc).match(/\$\s*([\d,]+)/);
    const price = priceMatch ? parseInt(priceMatch[1].replace(/,/g, ""), 10) : null;
    if (title) items.push({ title: clean(title), link, date, price });
  }
  return items;
}

function extract(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = block.match(re);
  return m ? m[1].trim() : "";
}

function extractLink(block) {
  // Craigslist RSS puts the link in rdf:about or a <link> tag
  const about = block.match(/rdf:about="([^"]+)"/i);
  if (about) return about[1];
  const link = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
  return link ? link[1].trim() : "";
}

function clean(s) {
  return s
    .replace(/<!\[CDATA\[/g, "")
    .replace(/\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}
