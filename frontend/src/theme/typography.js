const typography = {
  fontFamily: '"Inter", "Roboto", "Helvetica Neue", "Arial", sans-serif',

  h1: { fontSize: '2rem',    fontWeight: 700, letterSpacing: '-0.02em' },
  h2: { fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.01em' },
  h3: { fontSize: '1.5rem',  fontWeight: 600 },
  h4: { fontSize: '1.25rem', fontWeight: 600 },
  h5: { fontSize: '1.1rem',  fontWeight: 600 },
  h6: { fontSize: '1rem',    fontWeight: 600 },

  subtitle1: { fontSize: '0.875rem', fontWeight: 500, letterSpacing: '0.01em' },
  subtitle2: { fontSize: '0.8rem',   fontWeight: 500, color: 'inherit' },

  body1: { fontSize: '0.875rem', lineHeight: 1.6 },
  body2: { fontSize: '0.8rem',   lineHeight: 1.5 },

  caption: { fontSize: '0.72rem', letterSpacing: '0.03em' },

  // Used for KPI values on dashboards
  overline: {
    fontSize:      '0.68rem',
    fontWeight:    600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },

  button: {
    fontSize:      '0.8rem',
    fontWeight:    600,
    letterSpacing: '0.04em',
    textTransform: 'none',
  },
};

export default typography;
