import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  user: 'reader',
  password: process.env.READER_PASSWORD,
  database: 'top500',
  connectionLimit: 8,
  dateStrings: true,
});

export async function rows(sql, values = []) {
  const [result] = await pool.execute(sql, values);
  return result;
}
