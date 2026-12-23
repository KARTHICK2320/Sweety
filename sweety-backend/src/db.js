import pg from 'pg';

const { Pool, types } = pg;
types.setTypeParser(1082, (dateValue) => dateValue);
types.setTypeParser(1700, (numericValue) => Number(numericValue));

export function createPool(connectionString) {
  return new Pool({ connectionString });
}

const pool = createPool(process.env.DATABASE_URL);

export default pool;
