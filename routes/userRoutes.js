const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// ────────────────────────────────
// LOGIN Y LOGOUT
// ────────────────────────────────
router.get('/login', userController.showLogin);
router.post('/login', userController.login);
router.get('/logout', userController.logout);

// ────────────────────────────────
// DASHBOARDS POR ROL
// ────────────────────────────────
router.get('/admin', userController.adminDashboard);
router.get('/afiliado', userController.afiliadoDashboard);
router.get('/usuario', userController.userDashboard);

// ────────────────────────────────
// USUARIOS (CRUD)
// ────────────────────────────────
// Lista general de usuarios (visible solo para admin o según tu lógica)
router.get('/', userController.listUsers);

// Crear nuevo usuario
router.get('/users/add', userController.showUserForm);

// Editar usuario
router.get('/users/edit/:id', userController.editUserForm);

// Guardar usuario (nuevo o editado)
router.post('/users/save', userController.saveUser);

// Eliminar usuario
router.get('/users/delete/:id', userController.deleteUser);

// ────────────────────────────────
// EXPORTAR
// ────────────────────────────────
module.exports = router;
