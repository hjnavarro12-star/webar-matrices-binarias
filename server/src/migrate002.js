const { migrationPool } = require('./db');

const MIGRATION_ID = '002_schedule_detail';
const ADVISORY_LOCK_ID = 7342203;

async function migrate002(dbPool = migrationPool) {
  let client;
  let locked = false;
  try {
    client = await dbPool.connect();
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_ID]);
    locked = true;
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = await client.query('SELECT id FROM schema_migrations WHERE id = $1', [MIGRATION_ID]);
    if (applied.rowCount > 0) {
      await client.query('COMMIT');
      return;
    }

    await client.query('ALTER TABLE schedules ADD COLUMN IF NOT EXISTS teacher_email VARCHAR(200)');
    await client.query('ALTER TABLE schedules ADD COLUMN IF NOT EXISTS group_name VARCHAR(50)');
    await client.query('ALTER TABLE schedules ADD COLUMN IF NOT EXISTS credits SMALLINT');
    await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [MIGRATION_ID]);
    await client.query('COMMIT');

    console.log('[migrate002] Migración 002_schedule_detail completada.');
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    if (client) {
      if (locked) await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_ID]).catch(() => {});
      client.release();
    }
    await dbPool.end();
  }
}

if (require.main === module) {
  migrate002().catch(error => {
    console.error('[migrate002] Error:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { MIGRATION_ID, migrate002 };
