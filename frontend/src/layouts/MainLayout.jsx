import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Sidebar from '../components/layout/Sidebar';
import Header  from '../components/layout/Header';
import { SIDEBAR_OPEN_WIDTH, SIDEBAR_CLOSED_WIDTH } from '../components/layout/Sidebar';

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarW = sidebarOpen ? SIDEBAR_OPEN_WIDTH : SIDEBAR_CLOSED_WIDTH;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />

      <Box
        component="main"
        sx={{
          display:        'flex',
          flexDirection:  'column',
          flexGrow:       1,
          width:          `calc(100% - ${sidebarW}px)`,
          ml:             `${sidebarW}px`,
          transition:     'margin-left 0.22s ease, width 0.22s ease',
          minHeight:      '100vh',
        }}
      >
        <Header />

        <Box
          sx={{
            flexGrow:   1,
            p:          3,
            overflow:   'auto',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default MainLayout;
