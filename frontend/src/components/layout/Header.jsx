import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Box from '@mui/material/Box';
import ListItemIcon from '@mui/material/ListItemIcon';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import useAuth from '../../hooks/useAuth';

const PAGE_TITLES = {
  '/dashboard/executive':   'Dashboard Ejecutivo',
  '/dashboard/operational': 'Dashboard Operacional',
  '/clients':               'Clientes',
  '/users':                 'Usuarios',
  '/simulation':            'Simulación',
  '/geography':             'Geografía',
};

const Header = () => {
  const location          = useLocation();
  const navigate          = useNavigate();
  const { user, logout }  = useAuth();
  const [anchor, setAnchor] = useState(null);

  const pageTitle = PAGE_TITLES[location.pathname] ?? 'ApexGIS';
  const initials  = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '';

  const handleLogout = async () => {
    setAnchor(null);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        top:    0,
        zIndex: (theme) => theme.zIndex.drawer - 1,
      }}
    >
      <Toolbar sx={{ minHeight: 64 }}>
        {/* Page title */}
        <Typography variant="h6" fontWeight={600} sx={{ flexGrow: 1 }} color="text.primary">
          {pageTitle}
        </Typography>

        {/* User info + avatar */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {user && (
            <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="subtitle2" color="text.primary" lineHeight={1.2}>
                {user.firstName} {user.lastName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.email}
              </Typography>
            </Box>
          )}

          <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)}>
            <Avatar
              sx={{
                width:   34,
                height:  34,
                bgcolor: 'primary.main',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              {initials}
            </Avatar>
          </IconButton>
        </Box>

        {/* Dropdown menu */}
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          slotProps={{ paper: { sx: { mt: 1, minWidth: 180 } } }}
        >
          <MenuItem disabled sx={{ opacity: '1 !important' }}>
            <Typography variant="caption" color="text.secondary">
              {user?.role}
            </Typography>
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => setAnchor(null)}>
            <ListItemIcon><AccountCircleOutlinedIcon fontSize="small" /></ListItemIcon>
            Mi perfil
          </MenuItem>
          <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
            <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
            Cerrar sesión
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
