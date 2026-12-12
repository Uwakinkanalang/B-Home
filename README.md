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
- Authenticated Neon Function API source is in `backend/bhomeapi`; it verifies Managed Auth JWTs and scopes player-state access to the signed-in user
- `npm run build:api` bundles the API dependencies into `dist/bhomeapi.mjs` for a Neon Function ZIP deployment

## Run locally
```bash
npm install
npm run dev
```

## Important status
This is still a prototype, not a live multiplayer release:
- Browser-local saves restore on refresh and stay on the same browser/device; they are not cloud saves.
- The displayed bCash is test balance only. It is not connected to Barracks Bot and must not be treated as real currency.
- The first Neon Function deployment attempt failed because the runtime ZIP did not include bundled `pg` dependencies. The repository now includes an API bundling step; a bundled redeployment and live endpoint verification are still required.
- Gameplay mutations and full cloud-save synchronization are not yet wired to the game screens.
- Discord login still needs a Discord application's OAuth client ID and client secret, plus the Discord provider configuration in Neon Auth.
- Railway deployment remains blocked because the connected workspace reached its free-plan resource provisioning limit.

## Economy and security rules
Farming is the only intended bCash-generating activity. Buying seeds, furniture, outfits, and accessories spends bCash. Moving furniture and re-equipping owned cosmetics are free. Real wallet changes must be validated and confirmed by a trusted server-side Barracks Bot integration; never trust client-side balance edits.
