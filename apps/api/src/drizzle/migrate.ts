/**
 * Applies pending migrations, then exits. The container runs this before the server starts; it
 * needs no dev dependencies, unlike `pnpm db:migrate` (same migrations table, so both can be used).
 *
 *   node dist/drizzle/migrate.js <migrations folder>
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const LOG = "[migrate]";

async function main(): Promise<void> {
	const [, , migrationsFolder] = process.argv;
	if (!migrationsFolder) throw new Error("Usage: migrate <migrations folder>");
	const connectionString = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL;
	if (!connectionString) throw new Error("Missing required env var: DATABASE_URL");

	const pool = new Pool({ connectionString, max: 1 });
	try {
		await migrate(drizzle(pool), { migrationsFolder });
		console.log(`✅ ${LOG} database is up to date`);
	} finally {
		await pool.end();
	}
}

main().catch((err: unknown) => {
	console.error(`❌ ${LOG}`, err);
	process.exitCode = 1;
});
