import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LayersIcon from '@mui/icons-material/Layers';
import useAuth from '../../hooks/useAuth';
import { ROLES } from '../../utils/constants';

const LoginPage = () => {
  const navigate        = useNavigate();
  const { login }       = useAuth();

  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [showPwd,   setShowPwd]   = useState(false);
  const [error,     setError]     = useState('');
  const [loading,   setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Completá todos los campos.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const user = await login(email.trim(), password);
      // Clients go to executive dashboard; admins/CS to operational
      if (user.role === ROLES.CLIENT) {
        navigate('/dashboard/executive', { replace: true });
      } else {
        navigate('/dashboard/operational', { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Credenciales incorrectas. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display:    'flex',
        minHeight:  '100vh',
        bgcolor:    'background.default',
      }}
    >
      {/* ── Left: brand panel ──────────────────────────────────────── */}
      <Box
        sx={{
          display:         { xs: 'none', md: 'flex' },
          flexDirection:   'column',
          justifyContent:  'center',
          alignItems:      'flex-start',
          width:           '46%',
          px:              8,
          bgcolor:         'apex.navyDeep',
          borderRight:     '1px solid',
          borderColor:     'divider',
          position:        'relative',
          overflow:        'hidden',
        }}
      >
        {/* Decorative rings */}
        <Box sx={{
          position: 'absolute', right: -120, top: '50%',
          transform: 'translateY(-50%)',
          width: 420, height: 420,
          borderRadius: '50%',
          border: '1px solid rgba(21,101,192,0.18)',
        }} />
        <Box sx={{
          position: 'absolute', right: -60, top: '50%',
          transform: 'translateY(-50%)',
          width: 280, height: 280,
          borderRadius: '50%',
          border: '1px solid rgba(21,101,192,0.12)',
        }} />

        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 5 }}>
            <LayersIcon sx={{ color: 'primary.main', fontSize: 38 }} />
            <Typography variant="h4" fontWeight={800} color="text.primary" letterSpacing="-0.03em">
              ApexGIS
            </Typography>
          </Box>

          <Typography
            variant="h5"
            fontWeight={700}
            color="text.primary"
            sx={{ mb: 2, lineHeight: 1.3, maxWidth: 340 }}
          >
            Inteligencia operacional para contact centers
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320, lineHeight: 1.8 }}>
            Monitoreá métricas, gestioná clientes y simulá escenarios
            operativos desde una sola plataforma.
          </Typography>

          <Box sx={{ mt: 6, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {['Dashboards en tiempo real', 'Análisis geoespacial', 'Simulador operacional'].map((f) => (
              <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 6, height: 6, borderRadius: '50%',
                    bgcolor: 'primary.main', flexShrink: 0,
                  }}
                />
                <Typography variant="body2" color="text.secondary">{f}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* ── Right: form panel ──────────────────────────────────────── */}
      <Box
        sx={{
          flex:           1,
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          px:             { xs: 3, sm: 6 },
          py:             4,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width:    '100%',
            maxWidth: 400,
            p:        { xs: 3, sm: 4 },
          }}
        >
          {/* Mobile brand mark */}
          <Box
            sx={{
              display:        { xs: 'flex', md: 'none' },
              alignItems:     'center',
              gap:            1,
              mb:             3,
              justifyContent: 'center',
            }}
          >
            <LayersIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h6" fontWeight={800} color="text.primary">
              ApexGIS
            </Typography>
          </Box>

          <Typography variant="h6" fontWeight={700} color="text.primary" gutterBottom>
            Iniciar sesión
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Ingresá tus credenciales para continuar.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField
              label="Correo electrónico"
              type="email"
              fullWidth
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              sx={{ mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              label="Contraseña"
              type={showPwd ? 'text' : 'password'}
              fullWidth
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              sx={{ mb: 3 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPwd((v) => !v)}
                        tabIndex={-1}
                        edge="end"
                      >
                        {showPwd
                          ? <VisibilityOff fontSize="small" />
                          : <Visibility fontSize="small" />
                        }
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={loading}
              sx={{ fontWeight: 600 }}
            >
              {loading
                ? <CircularProgress size={22} thickness={4} color="inherit" />
                : 'Ingresar'
              }
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default LoginPage;
