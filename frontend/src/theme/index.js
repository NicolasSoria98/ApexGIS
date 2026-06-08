import { createTheme } from '@mui/material/styles';
import palette    from './palette';
import typography from './typography';

const theme = createTheme({
  palette,
  typography,
  shape: { borderRadius: 8 },

  components: {
    // ── Global scrollbar ───────────────────────────────────────────
    MuiCssBaseline: {
      styleOverrides: {
        '*': { boxSizing: 'border-box' },
        body: {
          scrollbarWidth: 'thin',
          scrollbarColor: `${palette.primary.main} ${palette.background.paper}`,
        },
        '*::-webkit-scrollbar':       { width: '6px', height: '6px' },
        '*::-webkit-scrollbar-track': { background: palette.background.paper },
        '*::-webkit-scrollbar-thumb': {
          backgroundColor: palette.primary.main,
          borderRadius:    '3px',
        },
      },
    },

    // ── AppBar ─────────────────────────────────────────────────────
    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: palette.background.paper,
          borderBottom:    `1px solid ${palette.divider}`,
        },
      },
    },

    // ── Drawer / Sidebar ──────────────────────────────────────────
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: palette.apex.navyDeep,
          borderRight:     `1px solid ${palette.divider}`,
          backgroundImage: 'none',
        },
      },
    },

    // ── Card ──────────────────────────────────────────────────────
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border:          `1px solid ${palette.divider}`,
        },
      },
    },

    // ── Paper ─────────────────────────────────────────────────────
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },

    // ── Button ────────────────────────────────────────────────────
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root:          { borderRadius: '6px' },
        containedPrimary: {
          '&:hover': { backgroundColor: palette.primary.light },
        },
      },
    },

    // ── TextField ────────────────────────────────────────────────
    MuiTextField: {
      defaultProps: { variant: 'outlined', size: 'small' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: palette.divider,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: palette.primary.main,
          },
        },
      },
    },

    // ── Table ─────────────────────────────────────────────────────
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            backgroundColor: palette.apex.navyRaised,
            color:           palette.text.secondary,
            fontWeight:      600,
            fontSize:        '0.7rem',
            textTransform:   'uppercase',
            letterSpacing:   '0.08em',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: 'rgba(255,255,255,0.03)' },
        },
      },
    },

    // ── Chip ──────────────────────────────────────────────────────
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: '4px', fontWeight: 500 },
      },
    },

    // ── Tooltip ───────────────────────────────────────────────────
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: {
          backgroundColor: palette.apex.navyRaised,
          border:          `1px solid ${palette.divider}`,
          fontSize:        '0.75rem',
        },
        arrow: { color: palette.apex.navyRaised },
      },
    },

    // ── List / Nav items ──────────────────────────────────────────
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius:    '6px',
          margin:          '2px 8px',
          '&.Mui-selected': {
            backgroundColor: `${palette.primary.main}22`,
            color:           palette.primary.light,
            '&:hover': { backgroundColor: `${palette.primary.main}33` },
          },
          '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' },
        },
      },
    },
  },
});

export default theme;
