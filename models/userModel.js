const sql = require('mssql');

// Configuración de la conexión a SQL Server
const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    options: {
        encrypt: false,              // No encriptar la conexión
        trustServerCertificate: true 
    }
};

module.exports = {
    // Obtener todos los usuarios
    getAllUsers: async () => {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .query('SELECT id, username, email, role FROM Users');
        return result.recordset;
    },

    // Obtener usuario por username y password (login)
    getUserByUsernameAndPassword: async (username, password) => {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('username', sql.VarChar, username)
            .input('password', sql.VarChar, password)
            .query('SELECT id, username, email, role FROM Users WHERE username = @username AND password = @password');
        return result.recordset[0]; // Retorna un solo usuario
    },

    // Obtener usuario por ID
    getUserById: async (id) => {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query('SELECT id, username, email, role FROM Users WHERE id = @id');
        return result.recordset[0];
    },

    // Agregar un usuario
    addUser: async ({ username, email, password, role }) => {
        const pool = await sql.connect(config);
        await pool.request()
            .input('username', sql.VarChar, username)
            .input('email', sql.VarChar, email)
            .input('password', sql.VarChar, password)
            .input('role', sql.VarChar, role)
            .query('INSERT INTO Users (username, email, password, role) VALUES (@username, @email, @password, @role)');
    },

    // Actualizar usuario existente
    updateUser: async ({ id, username, email, password, role }) => {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.Int, id)
            .input('username', sql.VarChar, username)
            .input('email', sql.VarChar, email)
            .input('password', sql.VarChar, password)
            .input('role', sql.VarChar, role)
            .query('UPDATE Users SET username = @username, email = @email, password = @password, role = @role WHERE id = @id');
    },

    // Eliminar usuario
    deleteUser: async (id) => {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.Int, id)
            .query('DELETE FROM Users WHERE id = @id');
    }
};
