/* One disposable worker per run. SQLite and its virtual files stay in memory.
 * No phone databases or native bridge. Only the SQL lab loads WebAssembly. */
(function (root) {
  "use strict";
  var sampleData = [
    "CREATE TABLE classes (id INTEGER PRIMARY KEY, name TEXT NOT NULL);",
    "INSERT INTO classes VALUES (1,'12A'),(2,'12B'),(3,'12C');",
    "CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL,",
    " class_id INTEGER REFERENCES classes(id), marks INTEGER CHECK(marks BETWEEN 0 AND 100));",
    "INSERT INTO students VALUES (1,'Amaya',1,86),(2,'Kasun',2,72),",
    " (3,'Nethmi',1,94),(4,'Ravi',3,68),(5,'Zahra',2,81),(6,'Sahan',3,57);"
  ].join("\n");

  function runSQL(SQL, code, seed) {
    if (typeof code !== "string" || !code.trim()) return { issue: "sqlEmpty" };
    if (code.length > 65536 || code.indexOf("\u0000") >= 0) return { issue: "sqlSize" };
    var db = new SQL.Database();
    var count = 0, sets = [], remaining = 65536, cells = 0, iterator;
    function display(value) {
      if (value instanceof Uint8Array) value = "[BLOB · " + value.length + " B]";
      if (typeof value === "bigint") value = value.toString();
      if (typeof value === "string") {
        remaining -= value.length;
        if (remaining < 0 || value.length > 4096) throw new Error("Result too large. Select fewer or shorter values.");
      }
      return value;
    }
    try {
      // SQLite's hard heap limit can only be lowered for this worker.
      db.run("PRAGMA hard_heap_limit=12582912; PRAGMA temp_store=MEMORY; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF;");
      if (seed) db.run(sampleData);
      var baseline = db.exec("SELECT total_changes()")[0].values[0][0];
      // Use SQLite's own parser to handle quotes, comments and multi-statement scripts.
      iterator = db.iterateStatements(code);
      for (var item = iterator.next(); !item.done; item = iterator.next()) {
        if (++count > 64) return { issue: "sqlLimit" };
        var statement = item.value;
        var more = statement.step(), names = statement.getColumnNames();
        if (!names.length) continue;
        if (names.length > 32 || sets.length >= 12) return { issue: "sqlLimit" };
        var table = { columns: names.map(display), rows: [], limited: false };
        while (more) {
          if (table.rows.length >= 100 || cells + names.length > 2000) {
            table.limited = true;
            break;
          }
          cells += names.length;
          table.rows.push(statement.get(null, { useBigInt: true }).map(display));
          more = statement.step();
        }
        sets.push(table);
      }
      if (!count) return { issue: "sqlEmpty" };
      var changes = db.exec("SELECT total_changes()")[0].values[0][0] - baseline;
      return { tables: sets, statements: count, changes: changes };
    } finally {
      if (iterator && iterator.return) iterator.return();
      db.close();
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = runSQL;
    return;
  }

  root.onmessage = function (event) {
    var job = event.data, start = Date.now();
    function unavailable() { root.postMessage({ issue: "sqlUnavailable" }); }
    function execute(SQL) {
      var result;
      try {
        result = runSQL(SQL, job.code, job.seed);
      } catch (e) {
        result = { error: "SQLite · " + String(e.message || e).slice(0, 512) };
      }
      result.elapsed = Date.now() - start;
      root.postMessage(result);
    }
    // Older WebViews can lack WebAssembly. Keep the JS build off the normal path.
    function fallback() {
      try {
        importScripts("sql-asm.js");
        root.initSqlJs().then(execute, unavailable);
      } catch (e) { unavailable(); }
    }
    if (!root.WebAssembly) { fallback(); return; }
    try {
      importScripts("sql-wasm-inline.js");
      root.initSqlJs().then(execute, fallback);
    } catch (e) { fallback(); }
  };
})(typeof self !== "undefined" ? self : this);
