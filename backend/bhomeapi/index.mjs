import pg from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL).origin;
const allowedOrigin = process.env.BHOME_ALLOWED_ORIGIN || "https://uwakinkanalang.github.io";

function headers(origin) {
  const permitted = origin === allowedOrigin || origin === allowedOrigin + "/"
    ? origin : allowedOrigin;
  return {
    "Access-Control-Allow-Origin": permitted,
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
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
async function loadOrCreatePlayer(client, authUserId) {
  const result = await client.query(
    `INSERT INTO players (auth_user_id, display_name)
     VALUES ($1, 'Homeowner')
     ON CONFLICT (auth_user_id) DO UPDATE SET updated_at = now()
     RETURNING id, display_name`,
    [authUserId]
  );
  const player = result.rows[0];
  await client.query(
    `INSERT INTO player_wallets (player_id, bcash_balance, source)
     VALUES ($1, 0, 'barracks_bot')
     ON CONFLICT (player_id) DO NOTHING`, [player.id]
  );
  await client.query("INSERT INTO homes (player_id) VALUES ($1) ON CONFLICT (player_id) DO NOTHING", [player.id]);

  // Starter inventory is granted once by the server, never accepted from the browser.
  await client.query(
    `INSERT INTO player_furniture (player_id,item_key,quantity)
     SELECT $1,item_key,1 FROM furniture_catalog WHERE item_key = ANY($2::text[])
     ON CONFLICT (player_id,item_key) DO NOTHING`,
    [player.id, ["sofa","table","plant","rug"]]
  );
  await client.query(
    `INSERT INTO player_seeds (player_id,crop_key,quantity)
     SELECT $1,crop_key,CASE crop_key WHEN 'carrot' THEN 3 WHEN 'tomato' THEN 1 ELSE 0 END
     FROM crop_catalog WHERE crop_key = ANY($2::text[])
     ON CONFLICT (player_id,crop_key) DO NOTHING`,
    [player.id, ["carrot","tomato","strawberry"]]
  );
  await client.query(
    `INSERT INTO player_wardrobe (player_id,item_key)
     SELECT $1,item_key FROM character_catalog WHERE item_key = ANY($2::text[])
     ON CONFLICT (player_id,item_key) DO NOTHING`,
    [player.id, ["hair-brown","outfit-basic"]]
  );
  await client.query(
    `INSERT INTO player_character (player_id,hair_key,outfit_key)
     VALUES ($1,'hair-brown','outfit-basic') ON CONFLICT (player_id) DO NOTHING`,
    [player.id]
  );
  await client.query(
    `INSERT INTO garden_plots (player_id,plot_number)
     SELECT $1,n FROM generate_series(1,4) n
     ON CONFLICT (player_id,plot_number) DO NOTHING`, [player.id]
  );
  const placementCount = await client.query(
    "SELECT count(*)::int AS count FROM furniture_placements WHERE player_id=$1", [player.id]
  );
  if (placementCount.rows[0].count === 0) {
    const starterLayout = [
      ["sofa",36,57,0],["table",54,65,0],["plant",76,28,0],["rug",48,48,0]
    ];
    for (let index=0; index<starterLayout.length; index++) {
      const [key,x,y,rotation] = starterLayout[index];
      await client.query(
        `INSERT INTO furniture_placements (player_id,item_key,room_key,x,y,rotation,z_index)
         VALUES ($1,$2,'Living Room',$3,$4,$5,$6)`,
        [player.id,key,x,y,rotation,index]
      );
    }
  }
  return player;
}
async function readState(client, player) {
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
  return {
    player, wallet: wallet.rows[0], home: home.rows[0],
    furniture: furniture.rows, placements: placements.rows, plots: plots.rows,
    seeds: seeds.rows, crops: crops.rows, products: products.rows,
    wardrobe: wardrobe.rows, character: character.rows[0] || null
  };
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
    const authUserId = await identify(request);
    if (!authUserId) return json({ error: "Unauthorized" }, 401, origin);

    if (url.pathname === "/api/state" && request.method === "GET") {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const player = await loadOrCreatePlayer(client, authUserId);
        const state = await readState(client, player);
        await client.query("COMMIT");
        return json(state, 200, origin);
      } catch (error) {
        await client.query("ROLLBACK");
        console.error("state_load_failed", error?.message);
        return json({ error: "Unable to load player state" }, 500, origin);
      } finally { client.release(); }
    }

    if (url.pathname === "/api/home/layout" && request.method === "PUT") {
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 32000) return json({ error: "Layout is too large" }, 413, origin);
        body = JSON.parse(raw);
      } catch { return json({ error: "Invalid JSON body" }, 400, origin); }
      const placements = body?.placements;
      const room = body?.activeRoom;
      const appearance = body?.character;
      if (!Array.isArray(placements) || placements.length > 100 ||
          typeof room !== "string" || room.length < 1 || room.length > 40 ||
          !appearance || typeof appearance !== "object" || Array.isArray(appearance)) {
        return json({ error: "Invalid home layout or character" }, 400, origin);
      }
      const appearanceKeys = {
        hair_key: appearance.hair_key ?? null,
        outfit_key: appearance.outfit_key ?? null,
        accessory_key: appearance.accessory_key ?? null,
        companion_key: appearance.companion_key ?? null
      };
      if (Object.values(appearanceKeys).some(value => value !== null && (typeof value !== "string" || value.length > 80))) {
        return json({ error: "Invalid character selection" }, 400, origin);
      }
      const clean = [];
      for (const item of placements) {
        if (!item || typeof item.item !== "string" ||
            !Number.isFinite(item.x) || item.x < 0 || item.x > 100 ||
            !Number.isFinite(item.y) || item.y < 0 || item.y > 100 ||
            !Number.isInteger(item.rotation) || item.rotation < 0 || item.rotation > 359) {
          return json({ error: "Invalid furniture placement" }, 400, origin);
        }
        clean.push({ item: item.item, x: item.x, y: item.y, rotation: item.rotation });
      }
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const player = await loadOrCreatePlayer(client, authUserId);
        const keys = [...new Set(clean.map(item => item.item))];
        if (keys.length) {
          const owned = await client.query(
            "SELECT item_key FROM player_furniture WHERE player_id=$1 AND quantity>0 AND item_key=ANY($2::text[])",
            [player.id, keys]
          );
          if (owned.rows.length !== keys.length) {
            await client.query("ROLLBACK");
            return json({ error: "You can only place furniture in your owned collection" }, 403, origin);
          }
        }
        await client.query("DELETE FROM furniture_placements WHERE player_id=$1", [player.id]);
        for (let index=0; index<clean.length; index++) {
          const item = clean[index];
          await client.query(
            `INSERT INTO furniture_placements (player_id,item_key,room_key,x,y,rotation,z_index)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [player.id,item.item,room,item.x,item.y,item.rotation,index]
          );
        }
        const selectedLooks = Object.values(appearanceKeys).filter(Boolean);
        if (selectedLooks.length) {
          const wardrobe = await client.query(
            "SELECT item_key FROM player_wardrobe WHERE player_id=$1 AND item_key=ANY($2::text[])",
            [player.id, [...new Set(selectedLooks)]]
          );
          if (wardrobe.rows.length !== new Set(selectedLooks).size) {
            await client.query("ROLLBACK");
            return json({ error: "You can only equip items in your wardrobe" }, 403, origin);
          }
        }
        await client.query(
          `INSERT INTO player_character (player_id,hair_key,outfit_key,accessory_key,companion_key,updated_at)
           VALUES ($1,$2,$3,$4,$5,now())
           ON CONFLICT (player_id) DO UPDATE SET hair_key=EXCLUDED.hair_key,
             outfit_key=EXCLUDED.outfit_key,accessory_key=EXCLUDED.accessory_key,
             companion_key=EXCLUDED.companion_key,updated_at=now()`,
          [player.id,appearanceKeys.hair_key,appearanceKeys.outfit_key,appearanceKeys.accessory_key,appearanceKeys.companion_key]
        );
        await client.query("UPDATE homes SET active_room=$2,updated_at=now() WHERE player_id=$1", [player.id,room]);
        const state = await readState(client, player);
        await client.query("COMMIT");
        return json({ ok: true, state }, 200, origin);
      } catch (error) {
        await client.query("ROLLBACK");
        console.error("home_layout_save_failed", error?.message);
        return json({ error: "Unable to save home layout" }, 500, origin);
      } finally { client.release(); }
    }
    return json({ error: "Not found" }, 404, origin);
  }
};
