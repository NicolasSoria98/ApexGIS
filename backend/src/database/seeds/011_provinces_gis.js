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

const norm = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const getRegionCode = (name) => {
  const n = norm(name);
  if (n.includes('ciudad') || n.includes('caba'))                              return 'CABA';
  if (n === 'buenos aires')                                                     return 'BA';
  if (['santa fe','cordoba','entre rios','la pampa'].some((p) => n.includes(p))) return 'PAMP';
  if (['jujuy','salta','tucuman','santiago del estero','catamarca','la rioja']
      .some((p) => n.includes(p)))                                              return 'NOA';
  if (['misiones','corrientes','chaco','formosa'].some((p) => n.includes(p)))   return 'NEA';
  if (['mendoza','san juan','san luis'].some((p) => n.includes(p)))             return 'CUYO';
  if (['neuquen','rio negro','chubut','santa cruz','tierra del fuego']
      .some((p) => n.includes(p)))                                              return 'PAT';
  return null;
};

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

  // ── Skip shapefile if provinces already loaded ──────────────────────────────
  const { rows: pCheck } = await client.query(
    'SELECT COUNT(*)::int AS cnt FROM provinces WHERE geometry IS NOT NULL'
  );
  if (pCheck[0].cnt > 0) {
    console.log('[011] Province geometries already loaded, skipping');
    return;
  }

  // ── Load provinces from IGN shapefile ───────────────────────────────────────
  let shapefile;
  try {
    shapefile = require('shapefile');
  } catch (_) {
    console.warn('[011] shapefile package not installed — skipping geometry load');
    return;
  }

  const shpPath = path.join(__dirname, '../../geodata/provincias/provincia.shp');
  const dbfPath = path.join(__dirname, '../../geodata/provincias/provincia.dbf');

  let source;
  try {
    source = await shapefile.open(shpPath, dbfPath, { encoding: 'ISO-8859-1' });
  } catch (e) {
    console.warn('[011] Cannot open shapefile:', e.message);
    return;
  }

  let inserted = 0;
  let result;
  while (!(result = await source.read()).done) {
    const feature = result.value;
    const name    = feature.properties.nam;
    const code    = String(feature.properties.in1 ?? '').padStart(2, '0');
    const geom    = JSON.stringify(feature.geometry);
    const regionCode = getRegionCode(name);
    const regionId   = regionCode ? regionMap[regionCode] : null;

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
