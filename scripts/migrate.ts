import { readFileSync } from "node:fs";
import pg from "pg";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await db.query(readFileSync(`db/${process.argv[2] === "seed" ? "seed" : "schema"}.sql`, "utf8"));
await db.end();
console.log("Done");
