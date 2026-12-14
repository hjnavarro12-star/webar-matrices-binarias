const assert = require('node:assert/strict');
const test = require('node:test');

const { MIGRATION_ID, migrate002 } = require('../src/migrate002');

test('tiene el ID de migración correcto', () => {
  assert.equal(MIGRATION_ID, '002_schedule_detail');
});

function createPoolDouble(applied) {
  const queries = [];
  let released = false;
  let ended = false;
  const client = {
    async query(text, params) {
      queries.push({ text, params });
      if (text.includes('SELECT id FROM schema_migrations')) {
        return { rowCount: applied ? 1 : 0, rows: applied ? [{ id: MIGRATION_ID }] : [] };
      }
      return { rowCount: 0, rows: [] };
    },
    release() {
      released = true;
    },
  };
  return {
    queries,
    pool: {
      async connect() {
        return client;
      },
      async end() {
        ended = true;
      },
    },
    wasReleased: () => released,
    wasEnded: () => ended,
  };
}

test('aplica los ALTER TABLE dentro de una transacción y libera el bloqueo', async () => {
  const double = createPoolDouble(false);
  const log = [];
  const originalLog = console.log;
  console.log = msg => log.push(msg);
  try {
    await migrate002(double.pool);
  } finally {
    console.log = originalLog;
  }

  const sql = double.queries.map(query => query.text);
  assert.ok(sql.some(text => text.includes('pg_advisory_lock')));
  assert.ok(sql.includes('BEGIN'));
  assert.ok(sql.some(text => text.includes('teacher_email')));
  assert.ok(sql.some(text => text.includes('group_name')));
  assert.ok(sql.some(text => text.includes('credits')));
  assert.ok(sql.some(text => text.includes('INSERT INTO schema_migrations')));
  assert.ok(sql.includes('COMMIT'));
  assert.ok(sql.some(text => text.includes('pg_advisory_unlock')));
  assert.equal(double.wasReleased(), true);
  assert.equal(double.wasEnded(), true);
  assert.ok(log.some(msg => msg.includes('002_schedule_detail')));
});

test('no repite DDL cuando la migración ya fue aplicada', async () => {
  const double = createPoolDouble(true);
  await migrate002(double.pool);

  const sql = double.queries.map(query => query.text);
  assert.equal(sql.some(text => text.includes('ALTER TABLE schedules')), false);
  assert.equal(sql.some(text => text.includes('INSERT INTO schema_migrations')), false);
  assert.ok(sql.includes('COMMIT'));
  assert.equal(double.wasReleased(), true);
  assert.equal(double.wasEnded(), true);
});

test('usa el advisory lock ID correcto (7342203)', async () => {
  const double = createPoolDouble(false);
  await migrate002(double.pool);

  const lockQuery = double.queries.find(query => query.text.includes('pg_advisory_lock'));
  assert.ok(lockQuery);
  assert.equal(lockQuery.params[0], 7342203);
});
