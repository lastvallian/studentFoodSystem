require('dotenv').config();
const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root@1234567',
    database: 'studentfood',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});


pool.getConnection((err, conn) => {
  if (!err) {
    conn.query('SELECT DATABASE() AS db', (err2, rows) => {
      console.log('⚙️ Using database:', rows[0].db);
      conn.release();
    });
  }
});

pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ MySQL connection failed:', err.message);
  } else {
    console.log('✅ MySQL connected successfully.');
    connection.release();
  }
});
module.exports = pool.promise();
