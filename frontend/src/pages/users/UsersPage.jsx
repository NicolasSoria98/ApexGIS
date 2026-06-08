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
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import IconButtonMui from '@mui/material/IconButton';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import usersService from '../../services/usersService';
import clientsService from '../../services/clientsService';
import useAuth from '../../hooks/useAuth';
import { ROLES } from '../../utils/constants';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ROLE_OPTIONS = [
  { value: ROLES.ADMIN,          label: 'Admin' },
  { value: ROLES.CLIENT_SUCCESS, label: 'Client Success' },
  { value: ROLES.CLIENT,         label: 'Cliente' },
];

const ROLE_CHIP = {
  [ROLES.ADMIN]:          { color: 'error',   label: 'Admin' },
  [ROLES.CLIENT_SUCCESS]: { color: 'warning', label: 'Client Success' },
  [ROLES.CLIENT]:         { color: 'info',    label: 'Cliente' },
};

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
};

// ─── Form vacío ───────────────────────────────────────────────────────────────
const EMPTY_FORM = {
  email: '', password: '', firstName: '', lastName: '',
  role: ROLES.CLIENT_SUCCESS, clientId: '',
};

// ─── UserFormDialog ───────────────────────────────────────────────────────────
const UserFormDialog = ({ open, onClose, onSaved, editing, clients }) => {
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [showPwd, setShowPwd] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (open) {
      setForm(editing ? {
        email:     editing.email      ?? '',
        password:  '',
        firstName: editing.first_name ?? '',
        lastName:  editing.last_name  ?? '',
        role:      editing.role_name  ?? ROLES.CLIENT_SUCCESS,
        clientId:  editing.client_id  ?? '',
      } : EMPTY_FORM);
      setError('');
      setShowPwd(false);
    }
  }, [open, editing]);

  const set = (field) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const next = { ...f, [field]: val };
      // Clear clientId when role changes away from CLIENT
      if (field === 'role' && val !== ROLES.CLIENT) next.clientId = '';
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Nombre y apellido son obligatorios.');
      return;
    }
    if (!editing && !form.password) {
      setError('La contraseña es obligatoria al crear un usuario.');
      return;
    }
    if (form.role === ROLES.CLIENT && !form.clientId) {
      setError('Seleccioná un cliente para el rol Cliente.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = editing
        ? {
            email:     form.email     || undefined,
            firstName: form.firstName || undefined,
            lastName:  form.lastName  || undefined,
            role:      form.role      || undefined,
            clientId:  form.role === ROLES.CLIENT ? Number(form.clientId) : null,
          }
        : {
            email:     form.email,
            password:  form.password,
            firstName: form.firstName,
            lastName:  form.lastName,
            role:      form.role,
            clientId:  form.role === ROLES.CLIENT ? Number(form.clientId) : undefined,
          };

      const saved = editing
        ? await usersService.update(editing.id, payload)
        : await usersService.create(payload);

      onSaved(saved, !!editing);
    } catch (err) {
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors?.length) {
        setError(apiErrors.map((e) => e.msg).join(' · '));
      } else {
        setError(err?.response?.data?.message ?? 'Error al guardar el usuario.');
      }
    } finally {
      setSaving(false);
    }
  };

  const activeClients = clients.filter((c) => c.is_active);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 700 }}>
        {editing ? 'Editar usuario' : 'Nuevo usuario'}
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}
        <Box
          component="form"
          id="user-form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
        >
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              label="Nombre *"
              value={form.firstName}
              onChange={set('firstName')}
              disabled={saving}
              fullWidth
              autoFocus
            />
            <TextField
              label="Apellido *"
              value={form.lastName}
              onChange={set('lastName')}
              disabled={saving}
              fullWidth
            />
          </Box>

          <TextField
            label="Email *"
            type="email"
            value={form.email}
            onChange={set('email')}
            disabled={saving || !!editing}
            fullWidth
            helperText={editing ? 'El email no puede modificarse.' : ''}
          />

          {!editing && (
            <TextField
              label="Contraseña *"
              type={showPwd ? 'text' : 'password'}
              value={form.password}
              onChange={set('password')}
              disabled={saving}
              fullWidth
              helperText="Mín. 8 caracteres, una mayúscula, un número y un carácter especial."
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButtonMui size="small" onClick={() => setShowPwd((v) => !v)} tabIndex={-1}>
                        {showPwd ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButtonMui>
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}

          <TextField
            select
            label="Rol *"
            value={form.role}
            onChange={set('role')}
            disabled={saving}
            fullWidth
          >
            {ROLE_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
            ))}
          </TextField>

          {form.role === ROLES.CLIENT && (
            <TextField
              select
              label="Cliente asignado *"
              value={form.clientId}
              onChange={set('clientId')}
              disabled={saving}
              fullWidth
              helperText="Solo aparecen clientes activos."
            >
              {activeClients.length === 0
                ? <MenuItem disabled value="">Sin clientes activos</MenuItem>
                : activeClients.map((c) => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))
              }
            </TextField>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button
          type="submit"
          form="user-form"
          variant="contained"
          disabled={saving}
          sx={{ minWidth: 120 }}
        >
          {saving
            ? <CircularProgress size={20} color="inherit" />
            : (editing ? 'Guardar cambios' : 'Crear usuario')
          }
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ─── ToggleConfirmDialog ──────────────────────────────────────────────────────
const ToggleConfirmDialog = ({ open, onClose, onConfirm, user, loading }) => (
  <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ fontWeight: 700 }}>
      {user?.is_active ? 'Desactivar usuario' : 'Activar usuario'}
    </DialogTitle>
    <DialogContent>
      <DialogContentText>
        {user?.is_active
          ? `¿Desactivar a "${user?.first_name} ${user?.last_name}"? No podrá iniciar sesión.`
          : `¿Activar a "${user?.first_name} ${user?.last_name}"?`
        }
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button onClick={onClose} disabled={loading}>Cancelar</Button>
      <Button
        onClick={onConfirm}
        variant="contained"
        color={user?.is_active ? 'error' : 'success'}
        disabled={loading}
        sx={{ minWidth: 100 }}
      >
        {loading
          ? <CircularProgress size={20} color="inherit" />
          : (user?.is_active ? 'Desactivar' : 'Activar')
        }
      </Button>
    </DialogActions>
  </Dialog>
);

// ─── UsersPage ────────────────────────────────────────────────────────────────
const UsersPage = () => {
  const { user: me } = useAuth();

  const [users,   setUsers]   = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing,  setEditing]  = useState(null);

  const [confirmOpen,  setConfirmOpen]  = useState(false);
  const [toggling,     setToggling]     = useState(false);
  const [toggleTarget, setToggleTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersData, clientsData] = await Promise.all([
        usersService.getAll(),
        clientsService.getAll(),
      ]);
      setUsers(usersData);
      setClients(clientsData);
    } catch {
      setError('No se pudo cargar la información.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleOpenCreate = () => { setEditing(null); setFormOpen(true); };
  const handleOpenEdit   = (u) => { setEditing(u);   setFormOpen(true); };
  const handleFormClose  = ()  => setFormOpen(false);

  const handleSaved = (saved, wasEdit) => {
    setFormOpen(false);
    if (wasEdit) {
      setUsers((prev) => prev.map((u) => u.id === saved.id ? saved : u));
    } else {
      setUsers((prev) => [saved, ...prev]);
    }
  };

  const handleToggleOpen  = (u) => { setToggleTarget(u); setConfirmOpen(true); };
  const handleToggleClose = ()  => { setConfirmOpen(false); setToggleTarget(null); };

  const handleToggleConfirm = async () => {
    setToggling(true);
    try {
      const result = await usersService.toggleStatus(toggleTarget.id);
      setUsers((prev) =>
        prev.map((u) => u.id === result.id ? { ...u, is_active: result.is_active } : u)
      );
      setConfirmOpen(false);
      setToggleTarget(null);
    } catch (err) {
      setError(err?.response?.data?.message ?? 'No se pudo cambiar el estado del usuario.');
      setConfirmOpen(false);
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Box>
      <PageTitle
        title="Usuarios"
        subtitle={`${users.length} usuario${users.length !== 1 ? 's' : ''} registrado${users.length !== 1 ? 's' : ''}`}
        action={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
            size="small"
          >
            Nuevo usuario
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mt: 2, mb: 1 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {users.length === 0 ? (
        <Paper
          sx={{
            mt: 3, p: 6,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            border: '1px dashed', borderColor: 'divider',
          }}
        >
          <PeopleAltOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled' }} />
          <Typography variant="body2" color="text.disabled">
            No hay usuarios registrados.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={handleOpenCreate}>
            Crear primer usuario
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ mt: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Rol</TableCell>
                <TableCell>Cliente asignado</TableCell>
                <TableCell>Último acceso</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((u) => {
                const chip   = ROLE_CHIP[u.role_name] ?? { color: 'default', label: u.role_name };
                const isSelf = u.id === me?.id;

                return (
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="text.primary">
                        {u.first_name} {u.last_name}
                        {isSelf && (
                          <Typography
                            component="span"
                            variant="caption"
                            color="text.disabled"
                            sx={{ ml: 1 }}
                          >
                            (vos)
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">{u.email}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={chip.label}
                        color={chip.color}
                        size="small"
                        sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {u.client_name ?? '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(u.last_login_at)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={u.is_active ? 'Activo' : 'Inactivo'}
                        color={u.is_active ? 'success' : 'default'}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Editar">
                        <IconButton size="small" onClick={() => handleOpenEdit(u)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={u.is_active ? 'Desactivar' : 'Activar'}>
                        <span>
                          <IconButton
                            size="small"
                            onClick={() => handleToggleOpen(u)}
                            color={u.is_active ? 'error' : 'success'}
                            disabled={isSelf}
                          >
                            <PowerSettingsNewIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <UserFormDialog
        open={formOpen}
        onClose={handleFormClose}
        onSaved={handleSaved}
        editing={editing}
        clients={clients}
      />

      <ToggleConfirmDialog
        open={confirmOpen}
        onClose={handleToggleClose}
        onConfirm={handleToggleConfirm}
        user={toggleTarget}
        loading={toggling}
      />
    </Box>
  );
};

export default UsersPage;
