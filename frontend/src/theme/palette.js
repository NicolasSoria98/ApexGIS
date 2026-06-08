// ── ApexGIS Design Tokens ─────────────────────────────────────────────────
// Aesthetic target: operational monitoring / observatories / BI tools
// NOT fintech startup — avoid gradients, neon, or excessive brightness

const NAVY_DEEP   = '#070F1A';  // sidebar, deepest surfaces
const NAVY_MID    = '#0B1929';  // page background
const NAVY_CARD   = '#0D2137';  // card / paper surfaces
const NAVY_RAISED = '#112D4E';  // elevated panels, table headers, hover states

const BLUE_DARK   = '#0D47A1';  // pressed state
const BLUE_MAIN   = '#1565C0';  // primary — buttons, links, active nav
const BLUE_HOVER  = '#1E88E5';  // hover
const BLUE_LIGHT  = '#42A5F5';  // badges, chips, info

const TEXT_STRONG    = '#E8EAF6';  // headings, important values
const TEXT_PRIMARY   = '#B0BEC5';  // body text
const TEXT_SECONDARY = '#78909C';  // labels, captions
const TEXT_DISABLED  = '#546E7A';  // disabled / placeholder

const BORDER = 'rgba(255, 255, 255, 0.08)';

const palette = {
  mode: 'dark',

  primary: {
    dark:         BLUE_DARK,
    main:         BLUE_MAIN,
    light:        BLUE_HOVER,
    contrastText: '#FFFFFF',
  },

  secondary: {
    dark:         '#37474F',
    main:         '#546E7A',
    light:        '#78909C',
    contrastText: '#FFFFFF',
  },

  background: {
    default: NAVY_MID,
    paper:   NAVY_CARD,
  },

  text: {
    primary:   TEXT_PRIMARY,
    secondary: TEXT_SECONDARY,
    disabled:  TEXT_DISABLED,
  },

  error:   { main: '#EF5350', contrastText: '#FFFFFF' },
  warning: { main: '#FFA726', contrastText: '#000000' },
  success: { main: '#66BB6A', contrastText: '#000000' },
  info:    { main: BLUE_LIGHT, contrastText: '#000000' },

  divider: BORDER,

  // Custom tokens accessible via theme.palette.apex.*
  apex: {
    navyDeep:   NAVY_DEEP,
    navyMid:    NAVY_MID,
    navyCard:   NAVY_CARD,
    navyRaised: NAVY_RAISED,
    blueLight:  BLUE_LIGHT,
    textStrong: TEXT_STRONG,
    border:     BORDER,
  },
};

export default palette;
