// variables de entorno desde .env
require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');

// Rutas
const userRoutes = require('./routes/userRoutes');

const app = express();
const port = process.env.PORT || 3000;

// (Si vas a desplegar detrás de proxy como Nginx/Render, etc.)
if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

// Parsers
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Estaticos
app.use(express.static(path.join(__dirname, 'public')));

// Motor de vistas (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Sesión
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false, // mejor práctica
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Exponer el usuario a todas las vistas EJS (navs, condicionales por rol, etc.)
app.use((req, res, next) => {
  res.locals.user = req.session?.user || null; // <- en EJS tendrás "user"
  next();
});

// Rutas principales
app.use('/', userRoutes);

// 404 simple (opcional)
app.use((req, res) => res.status(404).send('Página no encontrada'));

// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
