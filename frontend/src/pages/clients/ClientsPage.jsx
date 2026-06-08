import { useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import DialogContentText from '@mui/material/DialogContentText';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import clientsService from '../../services/clientsService';
import useAuth from '../../hooks/useAuth';
import { ROLES } from '../../utils/constants';

// ─── Form vacío ───────────────────────────────────────────────────────────────
const EMPTY_FORM = { name: '', code: '', email: '', phone: '', address: '' };

// ─── ClientFormDialog ─────────────────────────────────────────────────────────
const ClientFormDialog = ({ open, onClose, onSaved, editing }) => {
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing
        ? { name: editing.name ?? '', code: editing.code ?? '', email: editing.email ?? '',
            phone: editing.phone ?? '', address: editing.address ?? '' }
        : EMPTY_FORM
      );
      setError('');
    }
  }, [open, editing]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('El nombre es obligatorio.'); return; }
    setSaving(true);
    setError('');
    try {
      const saved = editing
        ? await clientsService.update(editing.id, form)
        : await clientsService.create(form);
      onSaved(saved, !!editing);
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Error al guardar el cliente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 700 }}>
        {editing ? 'Editar cliente' : 'Nuevo cliente'}
      </DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        <Box
          component="form"
          id="client-form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
        >
          <TextField
            label="Nombre *"
            value={form.name}
            onChange={set('name')}
            disabled={saving}
            autoFocus
            fullWidth
          />
          <TextField
            label="Código"
            value={form.code}
            onChange={set('code')}
            disabled={saving}
            fullWidth
            inputProps={{ style: { textTransform: 'uppercase' } }}
            helperText="Identificador único (ej: NEXO). Solo letras y números."
          />
          <TextField
            label="Email"
            type="email"
            value={form.email}
            onChange={set('email')}
            disabled={saving}
            fullWidth
          />
          <TextField
            label="Teléfono"
            value={form.phone}
            onChange={set('phone')}
            disabled={saving}
            fullWidth
          />
          <TextField
            label="Dirección"
            value={form.address}
            onChange={set('address')}
            disabled={saving}
            fullWidth
            multiline
            rows={2}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button
          type="submit"
          form="client-form"
          variant="contained"
          disabled={saving}
          sx={{ minWidth: 110 }}
        >
          {saving ? <CircularProgress size={20} color="inherit" /> : (editing ? 'Guardar cambios' : 'Crear cliente')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─── ToggleConfirmDialog ──────────────────────────────────────────────────────
const ToggleConfirmDialog = ({ open, onClose, onConfirm, client, loading }) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ fontWeight: 700 }}>
      {client?.is_active ? 'Desactivar cliente' : 'Activar cliente'}
    </DialogTitle>
    <DialogContent>
      <DialogContentText>
        {client?.is_active
          ? `¿Desactivar "${client?.name}"? Los usuarios asignados perderán acceso.`
          : `¿Activar "${client?.name}"?`
        }
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button onClick={onClose} disabled={loading}>Cancelar</Button>
      <Button
        onClick={onConfirm}
        variant="contained"
        color={client?.is_active ? 'error' : 'success'}
        disabled={loading}
        sx={{ minWidth: 100 }}
      >
        {loading
          ? <CircularProgress size={20} color="inherit" />
          : (client?.is_active ? 'Desactivar' : 'Activar')
        }
      </Button>
    </DialogActions>
  </Dialog>
);

// ─── ClientsPage ──────────────────────────────────────────────────────────────
const ClientsPage = () => {
  const { user }             = useAuth();
  const isAdmin              = user?.role === ROLES.ADMIN;

  const [clients,   setClients]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  const [formOpen,  setFormOpen]  = useState(false);
  const [editing,   setEditing]   = useState(null);

  const [confirmOpen,    setConfirmOpen]    = useState(false);
  const [toggling,       setToggling]       = useState(false);
  const [toggleTarget,   setToggleTarget]   = useState(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await clientsService.getAll();
      setClients(data);
    } catch {
      setError('No se pudo cargar la lista de clientes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClients(); }, [loadClients]);

  const handleOpenCreate = () => { setEditing(null); setFormOpen(true); };
  const handleOpenEdit   = (c)  => { setEditing(c);   setFormOpen(true); };
  const handleFormClose  = ()   => setFormOpen(false);

  const handleSaved = (saved, wasEdit) => {
    setFormOpen(false);
    if (wasEdit) {
      setClients((prev) => prev.map((c) => c.id === saved.id ? saved : c));
    } else {
      setClients((prev) => [...prev, saved].sort((a, b) => a.name.localeCompare(b.name)));
    }
  };

  const handleToggleOpen  = (c) => { setToggleTarget(c); setConfirmOpen(true); };
  const handleToggleClose = ()  => { setConfirmOpen(false); setToggleTarget(null); };

  const handleToggleConfirm = async () => {
    setToggling(true);
    try {
      const result = await clientsService.toggleStatus(toggleTarget.id);
      setClients((prev) =>
        prev.map((c) => c.id === result.id ? { ...c, is_active: result.is_active } : c)
      );
      setConfirmOpen(false);
      setToggleTarget(null);
    } catch {
      setError('No se pudo cambiar el estado del cliente.');
      setConfirmOpen(false);
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Box>
      <PageTitle
        title="Clientes"
        subtitle={`${clients.length} cliente${clients.length !== 1 ? 's' : ''} registrado${clients.length !== 1 ? 's' : ''}`}
        action={
          isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenCreate}
              size="small"
            >
              Nuevo cliente
            </Button>
          )
        }
      />

      {error && (
        <Alert severity="error" sx={{ mt: 2, mb: 1 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {clients.length === 0 ? (
        <Paper
          sx={{
            mt: 3, p: 6,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            border: '1px dashed', borderColor: 'divider',
          }}
        >
          <BusinessOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled' }} />
          <Typography variant="body2" color="text.disabled">
            No hay clientes registrados aún.
          </Typography>
          {isAdmin && (
            <Button variant="outlined" startIcon={<AddIcon />} onClick={handleOpenCreate}>
              Crear primer cliente
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ mt: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Código</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Teléfono</TableCell>
                <TableCell>Estado</TableCell>
                {isAdmin && <TableCell align="right">Acciones</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {clients.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      {c.name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                      {c.code ?? '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {c.email ?? '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {c.phone ?? '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={c.is_active ? 'Activo' : 'Inactivo'}
                      color={c.is_active ? 'success' : 'default'}
                      size="small"
                      sx={{ fontWeight: 600 }}
                    />
                  </TableCell>
                  {isAdmin && (
                    <TableCell align="right">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => handleOpenEdit(c)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={c.is_active ? 'Desactivar' : 'Activar'}>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleOpen(c)}
                          color={c.is_active ? 'error' : 'success'}
                        >
                          <PowerSettingsNewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ClientFormDialog
        open={formOpen}
        onClose={handleFormClose}
        onSaved={handleSaved}
        editing={editing}
      />

      <ToggleConfirmDialog
        open={confirmOpen}
        onClose={handleToggleClose}
        onConfirm={handleToggleConfirm}
        client={toggleTarget}
        loading={toggling}
      />
    </Box>
  );
};

export default ClientsPage;
