import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        minHeight:      '60vh',
        textAlign:      'center',
        gap:            2,
      }}
    >
      <Typography
        variant="h1"
        fontWeight={800}
        sx={{ fontSize: '6rem', color: 'primary.main', lineHeight: 1 }}
      >
        404
      </Typography>

      <Typography variant="h6" fontWeight={600} color="text.primary">
        Página no encontrada
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320 }}>
        La ruta que intentás acceder no existe o no tenés permisos para verla.
      </Typography>

      <Button
        variant="outlined"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mt: 1 }}
      >
        Volver
      </Button>
    </Box>
  );
};

export default NotFoundPage;
