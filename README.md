# B-Home 🏡

A cozy, mobile-friendly home design and farming game.

## Current prototype
- Personal room with selectable furniture
- Move and rotate furniture on the room canvas
- Furniture shop and owned collection
- Garden plots, seed shop, planting, harvesting, and raw crop sales
- Responsive desktop and mobile layout
- Neon Managed Better Auth account creation and email/password sign-in UI

## Backend foundation
- Dedicated Neon project: **B-Home** (AWS Singapore)
- PostgreSQL schema for players, homes, furniture, placements, crops, plots, seeds, processed goods, recipes, and bCash transaction reconciliation
- Managed Better Auth provisioned for the project
- Local development origin `http://localhost:5173` is trusted

## Run locally
```bash
npm install
npm run dev
```

## Planned next
- Discord OAuth (requires the B-Home Discord application's OAuth client ID and client secret)
- Persist room layouts, garden state, inventory, and player progress through authenticated server APIs
- Secure integration with Barracks Bot bCash
- Crop processing into higher-value goods
- More rooms, furniture, expansions, and garden upgrades

## Economy and security
Farming is the only bCash-generating activity in B-Home. The browser prototype's displayed balance is still temporary and is not the real Barracks Bot balance. The database includes an idempotent reconciliation ledger foundation; real wallet changes must be confirmed by a trusted server-side Barracks Bot integration, never by client-side balance edits.
