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
- Authenticated Neon Function API deployed at `https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech`
- `/health` checks API/database availability; authenticated `GET /api/state` provisions and reads the signed-in player's cloud profile, wallet record, home, inventory, garden, products, and wardrobe
- API verifies Managed Auth JWTs against Neon's injected JWKS and scopes reads to the authenticated user

## Run locally
```bash
npm install
npm run dev
```

## Important status
This is still a prototype, not a live multiplayer release:
- Browser-local saves restore on refresh and stay on the same browser/device; they are not cloud saves.
- The displayed bCash is test balance only. It is not connected to Barracks Bot and must not be treated as real currency.
- The authenticated cloud profile/state endpoint is live, but gameplay mutations and full cloud-save synchronization are not yet wired to the game screens.
- Discord login still needs a Discord application's OAuth client ID and client secret, plus the Discord provider configuration in Neon Auth.
- Deployment is blocked because the connected Railway workspace has reached its free-plan resource provisioning limit.

## Economy and security rules
Farming is the only intended bCash-generating activity. Buying seeds, furniture, outfits, and accessories spends bCash. Moving furniture and re-equipping owned cosmetics are free. Real wallet changes must be validated and confirmed by a trusted server-side Barracks Bot integration; never trust client-side balance edits.
