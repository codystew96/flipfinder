# FlipFinder v2 — Your Update Instructions

You already did the hard part. Your app is live at your vercel.app link.
This update swaps the broken Craigslist scanner for an eBay scanner that
actually works, and adds a "Setup" tab that diagnoses problems for you.

There are only TWO jobs. Job 1 takes 5 minutes. Job 2 takes about 15.

---

## JOB 1 — Put these new files on GitHub (5 minutes)

Vercel rebuilds your app AUTOMATICALLY every time you change files on
GitHub. You never have to click "Redeploy" for file changes. So:

1. Go to github.com and sign in.
2. Click your **flipfinder** repository.
3. Click the **"Add file"** button (near the top right) → choose
   **"Upload files"**.
4. Drag ALL the files from this folder onto the page:
   - the **pages** folder
   - **package.json**
   - **next.config.js**
   - **README.md**
   (Same drill as last time. GitHub replaces the old versions
   automatically because the names match.)
5. Scroll down, click the green **"Commit changes"** button.
6. Wait about 2 minutes. Vercel sees the change and rebuilds on its own.
7. Open your app link. You should see the new dark orange-and-steel look
   with four tabs: Scan, Score, Saved, Setup.

8. **Go to the Setup tab and press "Check my setup."**
   It will test everything and tell you in plain English what (if
   anything) still needs fixing — including whether your Anthropic key
   is working. Do what it says. That replaces all the detective work
   from the other night.

At this point "Score a deal" should work. That alone is the
money-making tool. Job 2 is optional but worth it.

---

## JOB 2 — Turn on the eBay scanner (about 15 minutes, free)

eBay gives out free keys because they WANT apps searching their
listings. No blocking, no gray area.

### Part A — Get your free eBay keys

1. Go to **developer.ebay.com** and click **Register** (top right).
   Sign in with your normal eBay account or make one — it's free.
2. After registering, you may see a question about why you want access —
   pick the option about **buying/browsing** ("Buy APIs").
3. Go to **"Your Account"** → **"Application Keys"** (sometimes called
   "Keysets").
4. You'll see two sections: **Sandbox** and **Production**.
   You want **PRODUCTION**. If it says "Create a keyset," click it.
5. In the Production section you'll see:
   - **App ID (Client ID)** — copy this
   - **Cert ID (Client Secret)** — click "show" if hidden, copy this
   Put both in your notes app. Don't screenshot them into a chat.

### Part B — Put the keys into Vercel

1. Go to vercel.com → your **flipfinder** project → **Settings** →
   **Environments** → click **Production**.
2. Add a new variable:
   - Key: **EBAY_CLIENT_ID**   Value: (paste your App ID)
3. Add another:
   - Key: **EBAY_CLIENT_SECRET**   Value: (paste your Cert ID)
4. Save both.
5. **One manual redeploy needed here** (key changes are the one thing
   that still needs it): click **Deployments** at the top → "..." on the
   newest one → **Redeploy**.
6. Open your app → **Setup** tab → **Check my setup**. When the eBay
   lines turn green, the Scan tab is live.

---

## How to use it day to day

- **Scan tab**: type what you hunt (dewalt, stihl, generator...), set a
  max price, scan. It pulls eBay's NEWEST listings — fresh deals other
  people haven't seen yet. Hit "Score it" on anything interesting.
- **Score tab**: your anywhere-tool. See something on Facebook
  Marketplace, OfferUp, or a yard sale? Type the item + condition +
  price. The AI grades it, tells you what it resells for, and your max
  offer.
- **Saved tab**: track deals. Mark them Bought (enter what you paid) and
  Sold (enter what you got) — it adds up your real profit over time.
- **Setup tab**: anything acting up? Press the button. It tells you the
  fix.

## If you get stuck

Screenshot whatever you're looking at and send it to Claude. One step at
a time, same as before.
