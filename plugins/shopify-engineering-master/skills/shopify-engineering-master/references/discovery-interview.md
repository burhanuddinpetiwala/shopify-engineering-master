# Discovery interview: what the merchant envisions

Audits measure the store against best practice. The interview measures it against **what this merchant is trying to do**, which is what decides priorities. A furniture store chasing high-ticket orders and a supplement store chasing repeat subscriptions need different homepages, PDPs and fixes.

## How to interview

- **Look before you ask.** Fetch the homepage, an About page and a product page first (or run `site-crawl.mjs`). Never ask what the store already shows (what they sell, their currency, their theme). Instead, confirm it: "You sell mid-priced home furniture in CAD, shipping across Canada. Is that right?"
- **Use the structured question tool** when the host has one (`AskUserQuestion` in Claude Code and the Claude apps): up to 4 questions per round, 2 to 4 options each, multi-select where answers are not exclusive, a recommended option first. The user can always type their own answer. Otherwise ask in plain text, numbered, in small batches.
- **Two or three rounds, not twenty questions.** Round 1 is required. Rounds 2 and 3 only for a redesign, a new build, or when round 1 answers open new questions.
- **Offer concrete options**, drawn from what you saw on the store and in the category. "Which of these feels closest: (a) calm premium, like Article; (b) bright value, like Wayfair; (c) clinical trust, like a pharmacy" beats "What style do you want?". Name competitor stores only as references for feel, never to copy.
- **Show, then ask** for visual choices: a screenshot of their current page with the problem marked, or two small mockups, gets a better answer than a description.
- **Stop when answers stop changing the plan.**

## Round 1 (always)

1. **Goal for the next 90 days.** More conversion from existing traffic / more traffic (SEO, AEO) / bigger orders (AOV) / more repeat customers / launch or relaunch / reduce support load. Multi-select, then ask which one wins if they conflict.
2. **Who buys.** Main customer types (for example: homeowners 35 to 60, clinics, gift buyers, B2B), and phone versus desktop share if they know it (Shopify Analytics > Sessions by device type gives it).
3. **Scope of change.** Fix problems only / refresh the current look / full redesign / new build. And: can code change, or settings and content only?
4. **Constraints.** Brand guidelines or colours that must stay, apps they depend on, deadlines (sale dates), budget for apps, regulated claims (health, supplements, children's products), languages and markets.

## Round 2 (redesign, new build, or brand work)

5. **Brand personality**, three words, offered as options built from what they sell (for example: trustworthy / warm / clinical / playful / premium / value / technical / eco).
6. **Reference stores** they like and dislike, and what specifically (navigation, photography, product page layout, tone).
7. **Hero products and collections**: what should sell more, what has the best margin, what is seasonal.
8. **Proof they have**: reviews (which app, how many), ratings, press, certifications, warranties, guarantees, real customer photos. Never plan around proof they don't have.
9. **Customer questions** the support inbox sees most (shipping times, sizing, returns, compatibility). These become FAQ, PDP content and AEO answers.

## Round 3 (only when needed)

10. **Customer journey specifics**: do people need to compare models, check compatibility, book, customise, buy in bulk, buy subscriptions?
11. **Operations that limit the UX**: shipping regions and times, pick-up, pre-orders, stock levels, B2B pricing.
12. **Content capacity**: who will write copy, take photos, keep the blog going?
13. **Success measure**: which number they will judge the work by (conversion rate, AOV, organic sessions, AI referral traffic, fewer support tickets).

## Store brief (save this; every agent reads it)

Write `store-brief.md` in the working folder (and to the user's project docs if the host has them):

```markdown
# Store brief: <store name> (<url>)
Updated: <date>

## Business
- Sells: …   Price band: …   Currency / markets: …   Plan: …
- Goal (90 days): <primary>, then <secondary>. Success measure: …
## Customers
- Segments: …   Device split: … (source)   Top questions: …
## Brand
- Personality: …   Must keep: logo, colours …, fonts …   References: likes …, dislikes …
## Scope and constraints
- Change level: …   Code allowed: yes/no   Apps to keep: …   Deadlines: …   Regulated claims: …
## Proof available
- Reviews: app, count, average   Guarantees: …   Certifications: …
## Open questions
- …
```

Only record what the user said or what you measured. Mark assumptions as assumptions.
