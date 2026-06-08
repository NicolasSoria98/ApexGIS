import { useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import LayersIcon from '@mui/icons-material/Layers';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import useAuth from '../../hooks/useAuth';
import { ROLES } from '../../utils/constants';

export const SIDEBAR_OPEN_WIDTH   = 240;
export const SIDEBAR_CLOSED_WIDTH = 64;

const NAV_ITEMS = [
  {
    id:    'executive',
    label: 'Dashboard Ejecutivo',
    icon:  <BarChartOutlinedIcon fontSize="small" />,
    path:  '/dashboard/executive',
    roles: [ROLES.ADMIN, ROLES.CLIENT_SUCCESS, ROLES.CLIENT],
  },
  {
    id:    'operational',
    label: 'Dashboard Operacional',
    icon:  <SpeedOutlinedIcon fontSize="small" />,
    path:  '/dashboard/operational',
    roles: [ROLES.ADMIN, ROLES.CLIENT_SUCCESS],
  },
  { divider: true },
  {
    id:    'clients',
    label: 'Clientes',
    icon:  <BusinessOutlinedIcon fontSize="small" />,
    path:  '/clients',
    roles: [ROLES.ADMIN, ROLES.CLIENT_SUCCESS],
  },
  {
    id:    'users',
    label: 'Usuarios',
    icon:  <PeopleAltOutlinedIcon fontSize="small" />,
    path:  '/users',
    roles: [ROLES.ADMIN],
  },
  { divider: true },
  {
    id:    'simulation',
    label: 'Simulación',
    icon:  <ScienceOutlinedIcon fontSize="small" />,
    path:  '/simulation',
    roles: [ROLES.ADMIN, ROLES.CLIENT_SUCCESS],
  },
  {
    id:    'geography',
    label: 'Geografía',
    icon:  <MapOutlinedIcon fontSize="small" />,
    path:  '/geography',
    roles: [ROLES.ADMIN, ROLES.CLIENT_SUCCESS],
  },
];

const ROLE_LABELS = {
  [ROLES.ADMIN]:          'Admin',
  [ROLES.CLIENT_SUCCESS]: 'Client Success',
  [ROLES.CLIENT]:         'Cliente',
};

const ROLE_CHIP_COLOR = {
  [ROLES.ADMIN]:          'error',
  [ROLES.CLIENT_SUCCESS]: 'warning',
  [ROLES.CLIENT]:         'info',
};

const Sidebar = ({ open, onToggle }) => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user }  = useAuth();

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => item.divider || item.roles.includes(user?.role)),
    [user?.role]
  );

  return (
    <Drawer
      variant="permanent"
      sx={{
        width:      open ? SIDEBAR_OPEN_WIDTH : SIDEBAR_CLOSED_WIDTH,
        flexShrink: 0,
        transition: 'width 0.22s ease',
        whiteSpace: 'nowrap',
        '& .MuiDrawer-paper': {
          width:      open ? SIDEBAR_OPEN_WIDTH : SIDEBAR_CLOSED_WIDTH,
          overflowX:  'hidden',
          transition: 'width 0.22s ease',
          display:    'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* ── Brand area ───────────────────────────────────────────── */}
      <Box
        sx={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: open ? 'space-between' : 'center',
          px:             open ? 2 : 0,
          py:             2,
          minHeight:      64,
          borderBottom:   '1px solid',
          borderColor:    'divider',
        }}
      >
        {open ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LayersIcon sx={{ color: 'primary.main', fontSize: 26 }} />
              <Typography variant="h6" fontWeight={700} color="text.primary" letterSpacing="-0.02em">
                ApexGIS
              </Typography>
            </Box>
            <IconButton size="small" onClick={onToggle}>
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          </>
        ) : (
          <IconButton size="small" onClick={onToggle}>
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      {/* ── Navigation ───────────────────────────────────────────── */}
      <List sx={{ px: open ? 1 : 0.5, py: 1.5, flexGrow: 1 }}>
        {visibleItems.map((item, idx) => {
          if (item.divider) {
            return <Divider key={`div-${idx}`} sx={{ my: 1, borderColor: 'divider' }} />;
          }

          const active = location.pathname === item.path;

          return (
            <Tooltip key={item.id} title={open ? '' : item.label} placement="right" arrow>
              <ListItemButton
                selected={active}
                onClick={() => navigate(item.path)}
                sx={{
                  borderRadius: '6px',
                  mb:           0.5,
                  minHeight:    42,
                  justifyContent: open ? 'initial' : 'center',
                  px:           open ? 1.5 : 0,
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth:       0,
                    mr:             open ? 1.5 : 'auto',
                    justifyContent: 'center',
                    color: active ? 'primary.light' : 'text.secondary',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {open && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      variant:    'body2',
                      fontWeight: active ? 600 : 400,
                      color:      active ? 'primary.light' : 'text.primary',
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      {/* ── User badge ───────────────────────────────────────────── */}
      {open && user && (
        <Box
          sx={{
            px:           2,
            py:           1.5,
            borderTop:    '1px solid',
            borderColor:  'divider',
          }}
        >
          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {user.firstName} {user.lastName}
          </Typography>
          <Chip
            label={ROLE_LABELS[user.role] ?? user.role}
            color={ROLE_CHIP_COLOR[user.role] ?? 'default'}
            size="small"
            sx={{ mt: 0.5, fontSize: '0.65rem', height: 18 }}
          />
        </Box>
      )}
    </Drawer>
  );
};

export default Sidebar;
