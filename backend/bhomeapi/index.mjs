import pg from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL).origin;

function headers(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json"
  };
}
function json(data, status=200, origin) {
  return new Response(JSON.stringify(data), { status, headers: headers(origin) });
}
async function identify(request) {
  const value = request.headers.get("authorization") || "";
  if (!value.toLowerCase().startsWith("bearer ")) return null;
  try {
    const { payload } = await jwtVerify(value.slice(7), jwks, { issuer });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch { return null; }
}

export default {
  async fetch(request) {
    const origin = request.headers.get("origin");
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      try {
        await pool.query("SELECT 1");
        return json({ ok: true, service: "bhome-api", database: "connected" }, 200, origin);
      } catch {
        return json({ ok: false, service: "bhome-api", database: "unavailable" }, 503, origin);
      }
    }
    if (url.pathname !== "/api/state" || request.method !== "GET") {
      return json({ error: "Not found" }, 404, origin);
    }
    const authUserId = await identify(request);
    if (!authUserId) return json({ error: "Unauthorized" }, 401, origin);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const playerResult = await client.query(
        `INSERT INTO players (auth_user_id, display_name)
         VALUES ($1, 'Homeowner')
         ON CONFLICT (auth_user_id) DO UPDATE SET updated_at = now()
         RETURNING id, display_name`,
        [authUserId]
      );
      const player = playerResult.rows[0];
      await client.query(
        `INSERT INTO player_wallets (player_id, bcash_balance, source)
         VALUES ($1, 0, 'barracks_bot')
         ON CONFLICT (player_id) DO NOTHING`,
        [player.id]
      );
      await client.query(
        `INSERT INTO homes (player_id) VALUES ($1)
         ON CONFLICT (player_id) DO NOTHING`,
        [player.id]
      );
      const [wallet, home, furniture, placements, plots, seeds, crops, products, wardrobe, character] = await Promise.all([
        client.query("SELECT bcash_balance, source, last_synced_at FROM player_wallets WHERE player_id=$1", [player.id]),
        client.query("SELECT name, active_room, room_expansions, garden_expansions FROM homes WHERE player_id=$1", [player.id]),
        client.query("SELECT item_key, quantity FROM player_furniture WHERE player_id=$1 ORDER BY item_key", [player.id]),
        client.query("SELECT item_key, room_key, x, y, rotation, z_index FROM furniture_placements WHERE player_id=$1 ORDER BY z_index,id", [player.id]),
        client.query("SELECT plot_number, crop_key, planted_at, ready_at FROM garden_plots WHERE player_id=$1 ORDER BY plot_number", [player.id]),
        client.query("SELECT crop_key, quantity FROM player_seeds WHERE player_id=$1 ORDER BY crop_key", [player.id]),
        client.query("SELECT crop_key, quantity FROM player_crops WHERE player_id=$1 ORDER BY crop_key", [player.id]),
        client.query("SELECT product_key, quantity FROM player_products WHERE player_id=$1 ORDER BY product_key", [player.id]),
        client.query("SELECT item_key FROM player_wardrobe WHERE player_id=$1 ORDER BY item_key", [player.id]),
        client.query("SELECT hair_key, outfit_key, accessory_key, companion_key FROM player_character WHERE player_id=$1", [player.id])
      ]);
      await client.query("COMMIT");
      return json({
        player, wallet: wallet.rows[0], home: home.rows[0],
        furniture: furniture.rows, placements: placements.rows, plots: plots.rows,
        seeds: seeds.rows, crops: crops.rows, products: products.rows,
        wardrobe: wardrobe.rows, character: character.rows[0] || null
      }, 200, origin);
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("state_load_failed", error?.message);
      return json({ error: "Unable to load player state" }, 500, origin);
    } finally {
      client.release();
    }
  }
};
