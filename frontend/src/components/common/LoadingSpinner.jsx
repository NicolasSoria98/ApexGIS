import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

const LoadingSpinner = ({ fullScreen = false, size = 40 }) => (
  <Box
    sx={{
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
      ...(fullScreen && { minHeight: '100vh' }),
    }}
  >
    <CircularProgress size={size} />
  </Box>
);

export default LoadingSpinner;
