# Barracks bCash integration

B-Home uses the Barracks Bot economy as the only wallet source. The browser never sends a balance or a transaction amount.

## Discord account linking

The frontend uses Discord OAuth2 Authorization Code + PKCE with the Barracks Bot application's public client ID. After authorization, B-Home verifies the access token against Discord's `/users/@me` endpoint and confirms that the Discord account is a member of the configured Barracks guild before saving the Discord user ID to the B-Home player record.

Register this exact OAuth2 redirect URI in the Barracks Bot application's Discord Developer Portal:

```
https://uwakinkanalang.github.io/B-Home/
```

The application must allow the Authorization Code grant with PKCE (S256). Only the `identify` scope is requested.

## Server-to-server wallet bridge

The following environment variables are required by the Neon Function:

- `BARRACKS_BOT_API_URL`: the Barracks Bot Railway service URL.
- `BHOME_API_SECRET`: shared private credential used only by the Neon Function and Barracks Bot Railway service.
- `BHOME_DISCORD_REDIRECT_URI`: the registered redirect URI above.

The Barracks Bot Railway service must also have `BHOME_API_SECRET` set to the same value. Never expose this secret in Vite variables or frontend code.

## Transaction rules

- Seed, furniture, outfit and accessory purchases are server-priced debits.
- Selling harvested crops and processed products are server-priced credits.
- Only server-owned inventory can be sold.
- Every transaction uses an idempotency key on both services to prevent double charges or duplicate credits after retries.
- Crop planting, harvesting and kitchen processing remain server-authoritative.
- No browser-side balance changes are trusted.
