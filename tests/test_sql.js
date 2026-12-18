const assert = require('node:assert/strict');
const base = '../app/src/main/assets/www/js/';
const run = require(base + 'sql-runner.js');
global.window = {};
require(base + 'i18n.js');
const examples = window.ND_LAB_SAMPLES.sql;
delete global.window;

async function test(engine) {
  const SQL = await require(base + engine)();
  const query = (q, seed = true) => run(SQL, q, seed);
  const results = examples.map(s => query(s.code, s.seed !== false));
  assert.equal(results.length, 6);
  assert.deepEqual(results[0].tables[0].rows, [['Nethmi','94'],['Amaya','86'],['Zahra','81']]);
  assert.equal(results[1].tables[0].rows.length, 6);
  assert.deepEqual(results[1].tables[0].rows[0], ['Nethmi','12A','94']);
  assert.deepEqual(results[2].tables[0].rows, [['12A','2',90],['12B','2',76.5]]);
  assert.equal(results[3].changes, 2);
  assert.equal(results[3].tables[0].rows[1][1], 'Learning SQL');
  assert.equal(results[4].tables[0].rows.length, 5);
  assert.equal(results[4].changes, 2);
  assert.equal(results[5].tables.length, 2);
  assert.deepEqual(results[5].tables[1].rows.map(r=>r[0]), ['Nethmi','Amaya','Zahra']);
  assert.equal(query('SELECT count(*) FROM students').tables[0].rows[0][0], '6');
  assert.throws(() => query('SELECT * FROM students', false), /no such table/);
  assert.throws(() => query('SELECT * FROM books'), /no such table/);
  assert.throws(() => query('NOT A STATEMENT'), /syntax error/);
  assert.throws(() => query('INSERT INTO classes VALUES(1, 10)'), /UNIQUE/);
  assert.throws(() => query("INSERT INTO students VALUES(10,'Sam',11,90)"), /FOREIGN KEY/);
  assert.deepEqual(query("SELECT 'අ;ආ', NULL, 9007199254740993, x'ff'; -- end").tables[0].rows,
                    [['අ;ආ',null,'9007199254740993','[BLOB · 1 B]']]);
  const empty = query('SELECT name FROM students WHERE 0').tables[0];
  assert.deepEqual(empty.columns, ['name']);
  assert.deepEqual(empty.rows, []);
  const data = query('WITH RECURSIVE x(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM x) SELECT * FROM x;').tables[0];
  assert.equal(data.rows.length,100);
  assert(data.limited);
  assert.equal(query('-- comment only').issue,'sqlEmpty');
  assert.equal(query('SELECT 1;'.repeat(13)).issue,'sqlLimit');
  assert.equal(query(' '.repeat(66000)+'SELECT 2').issue,'sqlSize');
  assert.throws(() => query('SELECT zeroblob(70000000)'),/memory|too big/);
  assert.equal(query('SELECT 2').tables[0].rows[0][0],'2');
  console.log(engine, 'SQLite',query('SELECT sqlite_version()').tables[0].rows[0][0],
              'passed all SQL samples, limits, constraints and isolation tests');
}
(async () => {await test('sql-wasm-inline.js'); await test('sql-asm.js');})()
.catch(err => {console.error(err);process.exitCode=1;});
