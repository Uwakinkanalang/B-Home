# B-Home 🏡

B-Home is a standalone, mobile-friendly home-design, farming, kitchen, and character-life game. It has its own GitHub repository and Neon backend; it does not run inside Barracks Arcade or the Barracks Bot website.

## Game features
- Cozy three-room editor (Living Room, Bedroom, Kitchen) with touch/drag placement, precise movement, rotation, and independent cloud-saved layouts
- Furniture shop with living, bedroom, kitchen, and decor collections; owned items are checked against server inventory before placement
- Garden plots, seed purchases, server-timed planting, and harvesting
- Kitchen recipes with persistent, server-timed processing jobs
- Crop and finished-product sales
- Character customization with hair, outfits, accessories, and a companion
- Wardrobe purchases and free re-equipping of owned cosmetics
- Responsive desktop and mobile interface, with PWA install metadata

## Accounts and cloud data
- Neon Auth email/password accounts
- Per-account home, furniture, character, garden, seed, crop, product, and kitchen-job persistence
- The API verifies Neon Auth session tokens and scopes player records to the authenticated account
- Planting, harvesting, and kitchen processing are validated by the backend; the browser is not authoritative for crop timers or inventory changes

## Barracks bCash economy
B-Home is designed to use the member existing Barracks Bot bCash wallet, not a second currency.
- Discord account linking verifies the signed-in Discord identity and Barracks server membership.
- Seed, furniture, and character-item purchases are priced from server-side catalog tables.
- Crop and finished-product sales reserve server-owned inventory before the wallet transaction.
- Wallet changes are sent through the private Barracks Bot endpoint using a server-only shared secret.
- Transaction IDs are idempotent so retrying a request cannot intentionally charge or credit twice.
- Farming and farm products are the only intended source of new bCash in B-Home; shopping and seed purchases spend bCash.

The wallet bridge is implemented in both repositories, but a successful build or deployment alone is not proof of a completed live transaction. Discord OAuth settings, matching server secrets, the Barracks guild configuration, and an end-to-end member test are required before treating real bCash transactions as production-ready. Never place the shared secret in frontend code.

## Backend
- Dedicated Neon project: B-Home (plain-sound-34901522), AWS ap-southeast-1
- Neon Function source: backend/bhomeapi/index.mjs
- Function deployment bundle: npm run build:api creates dist/bhomeapi.zip
- Root CI runs the frontend build and API bundle build, then publishes the generated function artifact
- PostgreSQL schema includes player accounts, wallet sync state, furniture, room placements, garden plots, seeds, crops, recipes, processing jobs, products, character catalog, wardrobe, and transaction ledgers

## Local development

```bash
npm install
npm run dev
```

Build the frontend:

```bash
npm run build
```

Build the Neon Function deployment ZIP:

```bash
npm run build:api
```

## Deployment notes
- GitHub Pages uses the GitHub Actions workflow in .github/workflows/deploy-pages.yml.
- The repository Pages source must be set to GitHub Actions in repository settings.
- Neon Function deployments are independent of GitHub Pages deployments.
- The Barracks Bot integration remains a separate service; B-Home does not replace or host the bot.


## Farming content

- Six crops: carrot, tomato, strawberry, corn, blueberry, and pumpkin.
- Six matching kitchen recipes with server-timed processing and server-priced sales.
- Live countdown timers on growing garden plots.

- Server-calculated Garden XP: planting grants 2 XP and harvesting grants 10 XP; garden level is persisted in PostgreSQL.
- Garden expansion purchases unlock four additional plots at a time, with escalating server-priced bCash costs and a 44-plot maximum.
- Strawberry seeds unlock at Garden Level 2; both seed purchases and planting are checked against the server-side unlock level.

- Crop progression now unlocks strawberry at Garden Level 2, sweet corn at Level 3, blueberry at Level 4, and pumpkin at Level 5.
- Kitchen recipes inherit the unlock level of their ingredient crop; the API validates recipe access as well as the frontend.
