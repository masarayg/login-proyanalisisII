const { body, validationResult } = require('express-validator');
const userModel = require('../models/userModel');

// ───────────────────────────────────────────────────────────────
// Helpers
const VALID_ROLES = ['ADMIN', 'USER', 'AFILIADO'];
const toRole = (r) => (r || '').toString().trim().toUpperCase();

// ───────────────────────────────────────────────────────────────
// Middlewares de auth/roles
const authMiddleware = (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  next();
};

const allowRoles = (...roles) => {
  return (req, res, next) => {
    const u = req.session.user;
    if (!u) return res.status(401).send('No autenticado');
    if (!roles.includes(u.role)) return res.status(403).send('Acceso denegado');
    next();
  };
};

// Compatibilidad con tu código existente
const adminMiddleware = allowRoles('ADMIN');

// ───────────────────────────────────────────────────────────────
// Controlador
module.exports = {
  // Login (GET)
  showLogin: (req, res) => res.render('login', { error: null }),

  // Login (POST) con validaciones y redirección por rol
  login: [
    body('username').notEmpty().withMessage('El usuario es obligatorio'),
    body('password').notEmpty().withMessage('La contraseña es obligatoria'),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.render('login', { error: errors.array()[0].msg });
      }

      const { username, password } = req.body;
      try {
        // Debe devolver { id, username, email, role, ... } si es correcto
        const user = await userModel.getUserByUsernameAndPassword(username, password);
        if (!user) {
          return res.render('login', { error: 'Usuario o contraseña incorrectos.' });
        }

        // Normaliza/asegura el role en MAYÚSCULAS
        user.role = toRole(user.role);
        if (!VALID_ROLES.includes(user.role)) {
          return res.status(500).send('Rol de usuario inválido en la base de datos.');
        }

        // Guarda en sesión lo necesario
        req.session.user = {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        };

        // Redirección automática por rol
        if (user.role === 'ADMIN')    return res.redirect('/admin');
        if (user.role === 'AFILIADO') return res.redirect('/afiliado');
        return res.redirect('/usuario'); // USER
      } catch (err) {
        return res.status(500).send(err.message);
      }
    }
  ],

  // Logout
  logout: (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
  },

  // Listado de usuarios (acceso para autenticados; si lo quieres solo admin, agrega adminMiddleware)
  listUsers: [authMiddleware, async (req, res) => {
    try {
      const users = await userModel.getAllUsers();
      res.render('user-list', { users, currentUser: req.session.user });
    } catch (err) {
      res.status(500).send(err.message);
    }
  }],

  // Formulario crear usuario (solo ADMIN)
  showUserForm: [authMiddleware, adminMiddleware, (req, res) => {
    res.render('user-form', { user: null, errors: [] });
  }],

  // Formulario editar usuario (solo ADMIN)
  editUserForm: [authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const user = await userModel.getUserById(req.params.id);
      if (user) {
        user.role = toRole(user.role);
        res.render('user-form', { user, errors: [] });
      } else {
        res.status(404).send('Usuario no encontrado.');
      }
    } catch (err) {
      res.status(500).send(err.message);
    }
  }],

  // Guardar usuario (insert/update) — valida rol AFILIADO también
  saveUser: [
    authMiddleware, adminMiddleware,
    body('username').notEmpty().withMessage('El nombre de usuario es obligatorio'),
    body('email').isEmail().withMessage('Correo inválido'),
    body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
    body('role').notEmpty().withMessage('El rol es obligatorio'),
    async (req, res) => {
      const errors = validationResult(req);
      const payload = { ...req.body, role: toRole(req.body.role) };

      if (!errors.isEmpty()) {
        return res.render('user-form', { user: payload, errors: errors.array() });
      }
      if (!VALID_ROLES.includes(payload.role)) {
        return res.render('user-form', {
          user: payload,
          errors: [{ msg: 'Rol inválido. Use ADMIN, USER o AFILIADO.' }]
        });
      }

      const { id, username, email, password, role } = payload;
      try {
        if (id) await userModel.updateUser({ id, username, email, password, role });
        else    await userModel.addUser({ username, email, password, role });
        res.redirect('/'); // o redirige a /admin/usuarios si prefieres
      } catch (err) {
        res.status(500).send(err.message);
      }
    }
  ],

  // Eliminar usuario (solo ADMIN)
  deleteUser: [authMiddleware, adminMiddleware, async (req, res) => {
    try {
      await userModel.deleteUser(req.params.id);
      res.redirect('/');
    } catch (err) {
      res.status(500).send(err.message);
    }
  }],

  // ───────── Dashboards por rol (las rutas los llamarán)
  adminDashboard:   [authMiddleware, allowRoles('ADMIN'),    (req, res) => res.render('dashboard-admin')],
  afiliadoDashboard:[authMiddleware, allowRoles('AFILIADO','ADMIN'), (req, res) => res.render('dashboard-afiliado')],
  userDashboard:    [authMiddleware, allowRoles('USER','ADMIN'),     (req, res) => res.render('dashboard-usuario')],

  // Exporto middlewares por si quieres usarlos directo en rutas
  authMiddleware,
  adminMiddleware,
  allowRoles
};
