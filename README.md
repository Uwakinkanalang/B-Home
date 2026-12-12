# B-Home 🏡

A cozy, mobile-friendly home design, farming, and character-life game.

## Current prototype
- Personal room with selectable furniture; move, rotate, and place owned pieces
- Furniture shop and collection
- Garden plots, seed shop, planting, harvesting, and raw crop sales
- Kitchen processing: turn harvested crops into juice, sauce, and jam, then collect and sell finished goods
- Character creator with hair, outfits, accessories, and a bunny companion
- Wardrobe shop: buy once, then equip owned cosmetics freely
- Responsive desktop and mobile layout
- Browser-local save for home layout, inventory, garden, prototype balance, character and wardrobe

## Backend foundation
- Dedicated Neon project: **B-Home** (AWS Singapore)
- PostgreSQL schema for players, homes, furniture, placements, crops, plots, seeds, processed goods, recipes, bCash reconciliation, character cosmetics, and player wardrobe
- Neon Managed Auth provisioned; email/password UI is present

## Run locally
```bash
npm install
npm run dev
```

## Important status
This is still a prototype, not a live multiplayer release:
- Browser-local saves restore on refresh and stay on the same browser/device; they are not cloud saves.
- The displayed bCash is test balance only. It is not connected to Barracks Bot and must not be treated as real currency.
- Neon tables are created, but the game screens are not yet wired to authenticated server-side database APIs.
- Discord login needs a Discord application's OAuth client ID and client secret, plus the Discord provider configuration in Neon Auth.
- Deployment is blocked because the connected Railway workspace has reached its free-plan resource provisioning limit.

## Economy and security rules
Farming is the only intended bCash-generating activity. Buying seeds, furniture, outfits, and accessories spends bCash. Moving furniture and re-equipping owned cosmetics are free. Real wallet changes must be validated and confirmed by a trusted server-side Barracks Bot integration; never trust client-side balance edits.
