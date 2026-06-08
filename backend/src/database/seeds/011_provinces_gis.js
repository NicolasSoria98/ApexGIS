const fs   = require('fs');
const path = require('path');

const REGIONS = [
  { name: 'Buenos Aires', code: 'BA' },
  { name: 'CABA',         code: 'CABA' },
  { name: 'Pampeana',     code: 'PAMP' },
  { name: 'NOA',          code: 'NOA' },
  { name: 'NEA',          code: 'NEA' },
  { name: 'Cuyo',         code: 'CUYO' },
  { name: 'Patagonia',    code: 'PAT' },
];

module.exports = async (client) => {
  // ── Insert regions (idempotent per code) ────────────────────────────────────
  const regionMap = {};
  for (const r of REGIONS) {
    const { rows } = await client.query(
      `INSERT INTO regions (name, code) VALUES ($1, $2)
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [r.name, r.code]
    );
    regionMap[r.code] = rows[0].id;
  }
  console.log('[011] Regions upserted');

  // ── Skip if all 24 provinces already loaded ─────────────────────────────────
  const { rows: pCheck } = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM provinces WHERE geometry IS NOT NULL'
  );
  if (pCheck[0].cnt >= 24) {
    console.log('[011] Province geometries already loaded, skipping');
    return;
  }
  console.log(`[011] Found ${pCheck[0].cnt}/24 provinces — loading from pre-simplified GeoJSON`);

  // ── Load from pre-simplified GeoJSON (361KB vs 62MB shapefile) ──────────────
  const geojsonPath = path.join(__dirname, '../../geodata/provinces_simplified.geojson');
  let featureCollection;
  try {
    featureCollection = JSON.parse(fs.readFileSync(geojsonPath, 'utf8'));
  } catch (e) {
    console.warn('[011] Cannot read provinces_simplified.geojson:', e.message);
    return;
  }

  let inserted = 0;
  for (const feature of featureCollection.features) {
    const { name, code, regionCode } = feature.properties;
    const geom     = JSON.stringify(feature.geometry);
    const regionId = regionCode ? regionMap[regionCode] : null;

    await client.query(
      `INSERT INTO provinces (name, code, region_id, geometry)
       VALUES ($1, $2, $3, ST_SetSRID(ST_Multi(ST_GeomFromGeoJSON($4)), 4326))
       ON CONFLICT (code) DO UPDATE SET
         name      = EXCLUDED.name,
         region_id = EXCLUDED.region_id,
         geometry  = EXCLUDED.geometry`,
      [name, code, regionId, geom]
    );
    inserted++;
  }
  console.log(`[011] Inserted/updated ${inserted} provinces with geometry`);
};
