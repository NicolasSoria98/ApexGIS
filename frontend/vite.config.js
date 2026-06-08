import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    include: [
      '@emotion/react',
      '@emotion/styled',
      '@mui/material',
      '@mui/material/Select',
      '@mui/material/MenuItem',
      '@mui/material/Box',
      '@mui/material/Chip',
      '@mui/material/CircularProgress',
      '@mui/material/Divider',
      '@mui/material/Typography',
      '@mui/material/Paper',
      '@mui/icons-material',
      '@mui/icons-material/LightbulbOutlined',
      '@mui/icons-material/EmojiEventsOutlined',
      '@mui/icons-material/LayersOutlined',
      '@mui/icons-material/TrendingUp',
      '@mui/icons-material/TrendingDown',
      '@mui/icons-material/TrendingFlat',
      'recharts',
      'leaflet',
      'react-leaflet',
    ],
  },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
  },
})
