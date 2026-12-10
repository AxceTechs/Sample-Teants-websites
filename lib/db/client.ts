import pg from "pg";
pg.types.setTypeParser(1082, (v) => v);
const g = globalThis as { pool?: pg.Pool };
export const pool = (g.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 }));
