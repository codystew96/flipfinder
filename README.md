# FlipFinder — Your Setup Guide

You don't need to know any code. Follow these steps in order. Total time: about 30–45 minutes the first time.

There are 3 accounts you'll make, all free to start:
1. **GitHub** — where your app's files live online
2. **Vercel** — the free service that turns those files into a real website
3. **Anthropic** — where you get the AI key that powers the "Score a deal" feature

---

## PART 1 — Put the files on GitHub

1. Go to **github.com** and make a free account.
2. Click the **+** in the top-right corner → **New repository**.
3. Name it `flipfinder`. Leave everything else as-is. Click **Create repository**.
4. On the next page, click the link that says **"uploading an existing file"**.
5. Open the `flipfinder` folder I gave you. Drag ALL the files and folders inside it onto that GitHub page. (Make sure you include the `pages` folder — that's the important one.)
6. Click the green **Commit changes** button.

Your files are now online. 

---

## PART 2 — Get your AI key from Anthropic

1. Go to **console.anthropic.com** and make an account.
2. Click **Get API Keys** (or Settings → API Keys).
3. Click **Create Key**, name it `flipfinder`, and copy the long key it gives you.
   - It starts with `sk-ant-...`
   - COPY IT NOW and paste it somewhere safe (like a notes app). You can't see it again later.
4. Add a little money to your account under **Billing** — $5 is plenty to start. This is what pays for the AI scoring (fractions of a penny per use).

---

## PART 3 — Turn it into a real website with Vercel

1. Go to **vercel.com** and click **Sign Up**. Choose **"Continue with GitHub"** (this links them together).
2. Once in, click **Add New → Project**.
3. You'll see your `flipfinder` repository in the list. Click **Import** next to it.
4. BEFORE clicking Deploy, find the section called **Environment Variables**. Add one:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** paste the `sk-ant-...` key you copied earlier
   - Click **Add**.
5. Now click the big **Deploy** button.
6. Wait about a minute. When it's done, Vercel gives you a link like `flipfinder-xyz.vercel.app`.

**That link is your live app.** Open it on your phone or computer. It works. The scanning works now because Vercel's server can reach Craigslist (unlike the chat could).

---

## Using it on your phone like an app

1. Open your Vercel link in your phone's browser (Safari or Chrome).
2. **iPhone:** tap the Share button → "Add to Home Screen."
   **Android:** tap the menu (⋮) → "Add to Home screen."
3. Now it sits on your home screen with an icon, just like a real app.

---

## Want your own name like flipfinder.com?

In Vercel, go to your project → **Settings → Domains**. You can buy a custom domain (~$12/year) and connect it there. Totally optional — the free `.vercel.app` link works fine.

---

## If something breaks

- **Scan finds nothing:** try "Last week," raise the max price, add more categories. Some smaller cities have thin listings.
- **Scoring says "missing API key":** double-check Part 3, step 4. The name must be exactly `ANTHROPIC_API_KEY`. After adding it, go to Vercel → Deployments → click the "..." on the latest one → **Redeploy**.
- **Page won't load at all:** make sure the `pages` folder uploaded to GitHub with the files inside it.

That's it. You own this now.
