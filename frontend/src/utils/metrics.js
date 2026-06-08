export const KPI_META = {
  VOLUME:         { label: 'Volumen',          unit: 'contactos',  decimals: 0 },
  AHT:            { label: 'TMO',              unit: 'seg',        decimals: 0 },
  SLA_COMPLIANCE: { label: 'Nivel de Servicio',unit: '%',          decimals: 1 },
  CSAT:           { label: 'Satisfacción',     unit: '/ 5',        decimals: 2 },
  ABANDON_RATE:   { label: 'Abandono',         unit: '%',          decimals: 1 },
  FCR:            { label: 'Resolución (FCR)', unit: '%',          decimals: 1 },
};

export const formatKpi = (key, value) => {
  if (value == null) return '—';
  const meta = KPI_META[key];
  if (!meta) return String(value);
  return meta.decimals === 0
    ? Math.round(value).toLocaleString('es-AR')
    : value.toFixed(meta.decimals);
};

// Retorna el color de tendencia según dirección
export const trendColor = (trend) => {
  if (trend === 'improving') return 'success.main';
  if (trend === 'declining') return 'error.main';
  return 'text.disabled';
};

// Formatea eje X de gráfico: "2026-05-08" → "08/05"
export const fmtDay = (iso) => {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};
