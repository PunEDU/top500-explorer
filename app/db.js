import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  ...(process.env.DB_HOST
    ? { host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306) }
    : { socketPath: '/var/run/mysqld/mysqld.sock' }),
  user: process.env.DB_USER || 'reader',
  password: process.env.READER_PASSWORD,
  database: process.env.DB_NAME || 'top500',
  connectionLimit: 8,
  dateStrings: true,
});

export async function rows(sql, values = []) {
  const [result] = await pool.execute(sql, values);
  return result;
}
