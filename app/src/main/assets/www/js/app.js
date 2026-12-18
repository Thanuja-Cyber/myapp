/* ND ICT HUB - Main Application Controller (ES5 for Android 5.0.2+ Compatibility) */
(function () {
  var STORAGE_USER = "nd_ict_hub_username";
  var STORAGE_LANG = "nd_ict_hub_lang";

  var LAB_META = {
    python: { file: "main.py", mode: "console" },
    html: { file: "index.html", mode: "preview" },
    css: { file: "style.css", mode: "preview" },
    php: { file: "index.php", mode: "console" },
    sql: { file: "query.sql", mode: "sql" },
    pascal: { file: "program.pas", mode: "console" }
  };

  var state = {
    lang: "en",
    username: "",
    activeView: "home",
    activeLab: "python",
    cssSubTab: "css",
    buffers: {
      python: "",
      html: "",
      css: "",
      cssHtml: "",
      php: "",
      sql: "",
      pascal: ""
    },
    sampleIndex: {
      python: 0,
      html: 0,
      css: 0,
      php: 0,
      sql: 0,
      pascal: 0
    },
    pendingInputs: [],
    results: {},
    positions: {},
    labScroll: {},
    previewDocs: {},
    profile: "mid"
  };
  var root = document.documentElement;
  var tapPort = null;
  var worker = null, running = null, deadline, idleTimer;
  var editTimer, saveTimer, dirty = {}, navDirty = false, greetingKey, clockTimer;
  var restoreFrame = 0, previewFrame = 0, samples = {};
  var draftsKey = "nd.draft.";

  window.addEventListener("message", function (event) {
    if (event.source && event.source !== window) return;
    if (event.data === "nd.haptics" && event.ports && event.ports[0]) tapPort = event.ports[0];
  });

  function byId(id) {
    return document.getElementById(id);
  }

  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function storageSet(key, val) {
    try {
      localStorage.setItem(key, val);
      return true;
    } catch (err) {
      byId("save-warning").textContent = t("saveError");
      byId("save-warning").classList.remove("hidden");
      return false;
    }
  }

  function flush() {
    clearTimeout(saveTimer);
    for (var key in dirty) {
      if (storageSet(draftsKey + key, state.buffers[key])) delete dirty[key];
    }
    if (navDirty && storageSet("nd.workspace", JSON.stringify({
      view: state.activeView === "lab" ? state.activeLab : "home",
      css: state.cssSubTab, samples: state.sampleIndex
    }))) navDirty = false;
  }

  function scheduleSave(key) {
    if (key) dirty[key] = true;
    else navDirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 450);
  }

  function haptic() {
    try {
      if (tapPort) tapPort.postMessage("tap");
      else if (root.getAttribute("data-legacy-tap") === "true") window.prompt("nd.tap", "");
    } catch (ignored) { tapPort = null; }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function t(key) {
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function initDefaultBuffers() {
    var samples = window.ND_LAB_SAMPLES;
    state.buffers.python = samples.python[0].code;
    state.buffers.html = samples.html[0].code;
    state.buffers.css = samples.css[0].css;
    state.buffers.cssHtml = samples.css[0].html;
    state.buffers.php = samples.php[0].code;
    state.buffers.pascal = samples.pascal[0].code;
    state.buffers.sql = samples.sql[0].code;
    byId("sql-seed").checked = storageGet("nd.sql.seed") !== "off";
    if (getQueryParam("preview")) return;
    var prefs;
    try { prefs = JSON.parse(storageGet("nd.workspace")); } catch (e) {}
    if (prefs && prefs.samples) {
      Object.keys(state.sampleIndex).forEach(function (key) {
        var idx = prefs.samples[key];
        if (typeof idx === "number" && samples[key][idx]) state.sampleIndex[key] = idx;
      });
      if (prefs.css === "html") state.cssSubTab = "html";
      if (root.getAttribute("data-restore") === "true" && LAB_META[prefs.view]) {
        state.reopen = prefs.view;
      }
    }
    Object.keys(state.buffers).forEach(function (key) {
      var stored = storageGet(draftsKey + key);
      if (stored !== null) state.buffers[key] = stored;
    });
  }

  function applyLanguage() {
    root.lang = state.lang;
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    var els = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute("data-i18n");
      if (dict[k] !== undefined) {
        els[i].textContent = dict[k];
      }
    }

    var nameInput = byId("username-input");
    if (nameInput) { nameInput.placeholder = dict.usernamePlaceholder; }

    var toggles = [byId("onboard-lang-toggle"), byId("main-lang-toggle")];
    for (var j = 0; j < toggles.length; j++) {
      var tg = toggles[j];
      if (!tg) { continue; }
      tg.setAttribute("data-lang", state.lang);
      var opts = tg.querySelectorAll(".lang-option");
      for (var o = 0; o < opts.length; o++) {
        if (opts[o].getAttribute("data-val") === state.lang) {
          opts[o].classList.add("active");
        } else {
          opts[o].classList.remove("active");
        }
      }
    }

    var labKeys = Object.keys(LAB_META);
    for (var l = 0; l < labKeys.length; l++) {
      var lk = labKeys[l];
      var info = dict.labs[lk];
      byId("card-title-" + lk).textContent = info.title;
      byId("card-tag-" + lk).textContent = info.tag;
      byId("card-desc-" + lk).textContent = info.desc;
    }

    updateGreeting();
    if (state.activeView === "lab") {
      updateLabHeaderLabels();
      showResult();
    }
  }

  function toggleLanguage() {
    haptic();
    state.lang = state.lang === "en" ? "si" : "en";
    storageSet(STORAGE_LANG, state.lang);
    applyLanguage();
  }

  function getTimeSlot(hour) {
    if (hour >= 5 && hour < 12) { return "morning"; }
    if (hour >= 12 && hour < 17) { return "afternoon"; }
    if (hour >= 17 && hour < 20) { return "evening"; }
    return "night";
  }

  function formatClock(now) {
    var h = now.getHours();
    var m = now.getMinutes();
    var ampm = h >= 12 ? "PM" : "AM";
    var h12 = h % 12;
    if (h12 === 0) { h12 = 12; }
    return h12 + ":" + (m < 10 ? "0" + m : m) + " " + ampm;
  }

  function getQueryParam(key) {
    var search = window.location.search || "";
    if (!search) { return ""; }
    var pairs = search.slice(1).split("&");
    for (var i = 0; i < pairs.length; i++) {
      var kv = pairs[i].split("=");
      if (decodeURIComponent(kv[0]) === key) {
        return decodeURIComponent(kv[1] || "");
      }
    }
    return "";
  }

  function updateGreeting(forcedHour) {
    var now = new Date();
    var hour = (typeof forcedHour === "number" && !isNaN(forcedHour)) ? forcedHour : now.getHours();
    var slot = getTimeSlot(hour);
    var hero = byId("greeting-hero");
    if (!hero) { return; }

    var value = formatClock(now);
    if (byId("live-clock-text").textContent !== value) byId("live-clock-text").textContent = value;
    var key = slot + state.lang + state.username;
    if (key === greetingKey) return;
    greetingKey = key;
    hero.className = "greeting-hero glass-card theme-" + slot;

    var greetKey = "greeting" + slot.charAt(0).toUpperCase() + slot.slice(1);
    var labelKey = "timeLabel" + slot.charAt(0).toUpperCase() + slot.slice(1);
    var subKey = "greetingSub" + slot.charAt(0).toUpperCase() + slot.slice(1);

    byId("greeting-session-label").textContent = t(labelKey);
    byId("greeting-sub-text").textContent = t(subKey);

    var uname = state.username || "Learner";
    byId("greeting-main-text").innerHTML =
      escapeHtml(t(greetKey)) + ', <span class="greeting-username">' + escapeHtml(uname) + "</span>!";

    byId("greeting-visual").innerHTML = window.ND_SKY_SVGS[slot] || "";
    byId("header-user-name").textContent = uname;
  }

  function clock() {
    clearTimeout(clockTimer);
    if (document.hidden || state.activeView !== "home" || !state.username) return;
    updateGreeting();
    clockTimer = setTimeout(clock, 60020 - Date.now() % 60000);
  }

  function showScreen(id) {
    ["welcome-screen", "onboarding-screen", "main-app"].forEach(function (screen) {
      var el = byId(screen);
      el.classList.toggle("hidden", id !== screen);
      el.classList.toggle("active", id === screen);
    });
    if (id === "main-app" && !getQueryParam("preview")) clock();
  }

  function currentFile() {
    return state.activeLab === "css" && state.cssSubTab === "html" ? "cssHtml" : state.activeLab;
  }

  function saveCurrentEditorBuffer() {
    clearTimeout(editTimer);
    var key = currentFile();
    var value = byId("code-editor").value;
    if (state.buffers[key] !== value) {
      state.buffers[key] = value;
      scheduleSave(key);
      if (running) stopWorker();
      if (key === "sql") clearSQLResult();
    }
  }

  function rememberEditor() {
    var editor = byId("code-editor");
    saveCurrentEditorBuffer();
    if (restoreFrame) return; // A fast second tap should not overwrite pending scroll restoration.
    state.positions[currentFile()] = {
      start: editor.selectionStart, end: editor.selectionEnd,
      top: editor.scrollTop, left: editor.scrollLeft
    };
    state.labScroll[state.activeLab] = {
      top: byId("view-lab").scrollTop, bar: byId("samples-bar").scrollLeft,
      output: byId("console-output").scrollTop, symbols: byId("symbol-bar").scrollLeft
    };
  }

  function restoreEditor() {
    var key = currentFile(), editor = byId("code-editor");
    var pos = state.positions[key] || {};
    var scroll = state.labScroll[state.activeLab] || {};
    editor.value = state.buffers[key];
    cancelAnimationFrame(restoreFrame);
    restoreFrame = requestAnimationFrame(function () {
      restoreFrame = 0;
      // Touch clicks can collapse a selection at the end of their dispatch.
      if (document.activeElement !== editor) editor.setSelectionRange(pos.start || 0, pos.end || 0);
      editor.scrollTop = pos.top || 0;
      editor.scrollLeft = pos.left || 0;
      byId("view-lab").scrollTop = scroll.top || 0;
      byId("samples-bar").scrollLeft = scroll.bar || 0;
      byId("console-output").scrollTop = scroll.output || 0;
      byId("symbol-bar").scrollLeft = scroll.symbols || 0;
    });
  }

  function switchView(target, instant) {
    var current = state.activeView === "home" ? "home" : state.activeLab;
    if (current === target || (target !== "home" && !Object.prototype.hasOwnProperty.call(LAB_META, target))) return;
    if (!instant) haptic();
    if (current !== "home") {
      rememberEditor();
      cancelAnimationFrame(restoreFrame);
      restoreFrame = 0;
      cancelAnimationFrame(previewFrame);
      if (running) stopWorker();
      hidePreviews();
    }
    var home = target === "home";
    state.activeView = home ? "home" : "lab";
    if (!home) state.activeLab = target;
    if (home || current === "home") {
      byId("view-home").classList.toggle("hidden", !home);
      byId("view-home").classList.toggle("active", home);
      byId("view-lab").classList.toggle("hidden", home);
      byId("view-lab").classList.toggle("active", !home);
    }
    if (!home) loadLabWorkspace(target);
    var old = document.querySelector(".dock-item.active");
    if (old) old.classList.remove("active");
    document.querySelector('[data-nav="' + target + '"]').classList.add("active");
    if (!getQueryParam("preview")) { scheduleSave(); clock(); }
  }

  function updateLabHeaderLabels() {
    var lab = state.activeLab;
    var dict = window.ND_I18N[state.lang] || window.ND_I18N.en;
    var meta = LAB_META[lab];
    byId("lab-workspace-badge").setAttribute("src", "assets/logos/" + lab + ".svg");
    byId("lab-workspace-name").textContent = dict.labs[lab].title;

    var fileLabel = lab === "css"
      ? (state.cssSubTab === "css" ? "style.css" : "index.html")
      : meta.file;
    byId("file-label-pill").textContent = fileLabel;
    byId("editor-filename").textContent = fileLabel;
    byId("output-title").textContent = meta.mode === "preview" ? t("outputTitlePreview") :
      lab === "sql" ? t("sqlOutput") : t("outputTitleConsole");
  }

  function loadLabWorkspace(lab) {
    byId("view-lab").classList.toggle("is-sql", lab === "sql");
    byId("sql-options").classList.toggle("hidden", lab !== "sql");
    byId("css-subtabs").classList.toggle("hidden", lab !== "css");
    byId("file-label-pill").classList.toggle("hidden", lab === "css");
    renderSampleChips(lab);
    updateLabHeaderLabels();
    restoreEditor();
    showResult();
    if (LAB_META[lab].mode === "preview") {
      previewFrame = requestAnimationFrame(function () { renderPreview(false); });
    }
  }

  function chooseSample(index) {
    clearTimeout(editTimer);
    var lab = state.activeLab, item = window.ND_LAB_SAMPLES[lab][index];
    if (!item) return;
    if (running) stopWorker();
    if (lab === "sql") {
      setSeed(item.seed !== false);
      clearSQLResult();
    }
    state.sampleIndex[lab] = index;
    state.buffers[lab] = lab === "css" ? item.css : item.code;
    delete state.positions[lab];
    scheduleSave(lab);
    if (lab === "css") {
      state.buffers.cssHtml = item.html;
      delete state.positions.cssHtml;
      scheduleSave("cssHtml");
    }
    scheduleSave();
    byId("code-editor").value = state.buffers[currentFile()];
    renderSampleChips(lab);
    if (LAB_META[lab].mode === "preview") renderPreview(false);
  }

  function renderSampleChips(lab) {
    var bar = byId("samples-bar");
    if (!samples[lab]) {
      samples[lab] = window.ND_LAB_SAMPLES[lab].map(function (item, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "sample-chip";
        button.textContent = item.label;
        button.setAttribute("data-index", index);
        return button;
      });
    }
    if (bar.getAttribute("data-lab") !== lab) {
      var fragment = document.createDocumentFragment();
      samples[lab].forEach(function (button) { fragment.appendChild(button); });
      bar.textContent = "";
      bar.appendChild(fragment);
      bar.setAttribute("data-lab", lab);
    }
    samples[lab].forEach(function (button, index) {
      button.classList.toggle("active", state.sampleIndex[lab] === index);
    });
  }

  function setSeed(enabled) {
    byId("sql-seed").checked = enabled;
    byId("sql-schema-btn").disabled = !enabled;
    if (!enabled) toggleSchema(false);
    storageSet("nd.sql.seed", enabled ? "on" : "off");
  }

  function toggleSchema(open) {
    byId("sql-schema-btn").setAttribute("aria-expanded", String(open));
    byId("sql-schema").classList.toggle("hidden", !open);
  }

  function clearSQLResult() {
    if (state.results.sql) {
      delete state.results.sql;
      if (state.activeLab === "sql") showResult();
    }
  }

  // Column aliases and SQL data are always rendered as text, including HTML-like strings.
  function renderSQL(out, result) {
    var fragment = document.createDocumentFragment();
    function add(parent, tag, content, css) {
      var node = document.createElement(tag);
      if (content != null) node.textContent = String(content);
      if (css) node.className = css;
      parent.appendChild(node);
      return node;
    }
    result.tables.forEach(function (set) {
      var scroller = add(fragment, "div", null, "sql-scroll");
      var table = add(scroller, "table");
      var head = add(add(table, "thead"), "tr");
      set.columns.forEach(function (title) { add(head, "th", title).scope = "col"; });
      var body = add(table, "tbody");
      set.rows.forEach(function (row) {
        var tr = add(body, "tr");
        row.forEach(function (v) {
          add(tr, "td", v === null ? "NULL" : v, v === null ? "sql-null" : "");
        });
      });
      add(fragment, "div", set.limited ? t("sqlCapped") :
        t("sqlRows").replace("{n}", set.rows.length), set.limited ? "sql-warning" : "sql-count");
    });
    if (result.changes || !result.tables.length) {
      add(fragment, "div", t("sqlSummary").replace("{n}", result.statements)
        .replace("{c}", result.changes), "sql-summary");
    }
    out.textContent = "";
    out.appendChild(fragment);
  }

  function showResult() {
    var out = byId("console-output"), meta = byId("output-meta");
    var lab = state.activeLab, result = state.results[lab];
    var preview = LAB_META[lab].mode === "preview";
    out.classList.toggle("hidden", preview);
    byId("lab-run-btn").disabled = !!running;
    if (preview) { meta.textContent = t("renderedLive"); return; }
    var error = result && (result.error || (result.issue && t(result.issue)));
    var table = !!(lab === "sql" && result && result.tables && !running);
    out.classList.toggle("is-error", !!error && !running);
    out.classList.toggle("has-tables", table);
    if (table) renderSQL(out, result);
    else if (lab === "sql") out.textContent = running ? t("running") : error || t("sqlReady");
    else out.textContent = !result ? t("readyOutput") : error || result.text || t("emptyResult");
    meta.textContent = running ? t("running") : !result ? t("ready") :
      error ? t("failed") : t("executedIn").replace("{ms}", String(result.elapsed));
  }

  // Reveal the first few rows on short phone screens without moving the editor
  // if the result already fits. Recheck the active lab after the frame boundary.
  function revealSQLResult() {
    requestAnimationFrame(function () {
      if (state.activeView !== "lab" || state.activeLab !== "sql" || running || !state.results.sql) return;
      var pane = byId("view-lab"), out = byId("console-output");
      var rect = out.getBoundingClientRect();
      var edge = Math.min(rect.bottom, rect.top + 164);
      var extra = edge - pane.getBoundingClientRect().bottom + 6;
      if (extra > 0) pane.scrollTop += extra;
    });
  }

  function hidePreviews() {
    ["html", "css"].forEach(function (key) {
      var frame = byId(key === "html" ? "preview-iframe" : "css-frame");
      if (!frame || frame.classList.contains("hidden")) return;
      frame.classList.add("hidden");
      // Stop scripts and media on exit. Static previews can be reused without a new document.
      var doc = state.previewDocs[key] || "";
      if (/<(?:script|audio|video|iframe|object|embed)\b|\son\w+\s*=|javascript:/i.test(doc) ||
          doc.length > (state.profile === "low" ? 16384 : 131072)) {
        frame.removeAttribute("srcdoc");
        delete state.previewDocs[key];
      }
    });
  }

  function renderPreview(force) {
    var lab = state.activeLab;
    var frame = byId("preview-iframe");
    if (lab === "css") {
      if (!byId("css-frame")) {
        var copy = document.createElement("iframe");
        copy.id = "css-frame";
        copy.className = "preview-iframe hidden";
        copy.title = "CSS preview";
        copy.setAttribute("sandbox", "allow-scripts");
        frame.parentNode.appendChild(copy);
      }
      frame = byId("css-frame");
    }
    var doc = lab === "html" ? state.buffers.html :
      "<!DOCTYPE html><html><head><meta charset='UTF-8'><style>" + state.buffers.css +
      "</style></head><body>" + state.buffers.cssHtml + "</body></html>";
    if (state.previewDocs[lab] !== doc || force) {
      frame.srcdoc = doc;
      state.previewDocs[lab] = doc;
    }
    frame.classList.remove("hidden");
    byId("output-meta").textContent = t("renderedLive");
  }

  function stopWorker() {
    clearTimeout(deadline);
    clearTimeout(idleTimer);
    if (worker) worker.terminate();
    worker = null;
    running = null;
    if (state.activeView === "lab" && byId("lab-run-btn").disabled) showResult();
  }

  function executeCurrentLab(inputs) {
    if (running) return;
    saveCurrentEditorBuffer();
    var lab = state.activeLab;
    if (LAB_META[lab].mode === "preview") {
      cancelAnimationFrame(previewFrame);
      renderPreview(true);
      return;
    }
    var sql = lab === "sql";
    if (sql && worker) stopWorker();
    var job = { lab: lab, code: state.buffers[lab], inputs: inputs || [] };
    if (sql) job.seed = byId("sql-seed").checked;
    clearTimeout(idleTimer);
    running = job;
    showResult();
    function failed(reason) {
      if (running !== job) return;
      state.results[lab] = { issue: reason };
      stopWorker();
      if (sql) revealSQLResult();
    }
    try {
      if (!worker) worker = new Worker(sql ? "js/sql-runner.js" : "js/runner.js");
      worker.onerror = function (e) { e.preventDefault(); failed(sql ? "sqlUnavailable" : "runnerError"); };
      worker.onmessage = function (e) {
        if (running !== job) return;
        clearTimeout(deadline);
        running = null;
        if (sql) { worker.terminate(); worker = null; }
        var result = e.data;
        if (typeof result.prompt === "string") openInputModal(result.prompt, job.inputs);
        else state.results[lab] = result;
        showResult();
        byId("console-output").scrollTop = 0;
        if (sql) revealSQLResult();
        else idleTimer = setTimeout(stopWorker, { low: 5000, mid: 20000, high: 45000 }[state.profile]);
      };
      deadline = setTimeout(function () { failed("timeout"); }, 8000);
      worker.postMessage(job);
    } catch (e) { failed("runnerError"); }
  }

  function openInputModal(promptText, currentInputs) {
    var modal = byId("input-modal");
    var promptEl = byId("input-modal-prompt");
    var field = byId("input-modal-field");

    promptEl.textContent = promptText || "Enter value:";
    field.value = "";
    state.pendingInputs = currentInputs.slice();
    modal.classList.add("open");
    if (modal.classList.contains("open")) field.focus();
  }

  function submitInputModal() {
    var modal = byId("input-modal");
    var field = byId("input-modal-field");
    if (!modal.classList.contains("open")) return;
    var val = field.value;
    modal.classList.remove("open");
    var answers = state.pendingInputs.concat([val]);
    state.pendingInputs = [];
    field.value = "";
    executeCurrentLab(answers);
  }

  function openEditNameModal() {
    haptic();
    var modal = byId("edit-name-modal");
    var field = byId("edit-name-field");
    var errEl = byId("edit-name-error");
    field.value = state.username;
    errEl.textContent = "";
    modal.classList.add("open");
    if (modal.classList.contains("open")) field.focus();
  }

  function insertSymbol(sym) {
    haptic();
    var editor = byId("code-editor");
    var start = editor.selectionStart || 0;
    var end = editor.selectionEnd || 0;
    var val = editor.value;
    editor.value = val.slice(0, start) + sym + val.slice(end);
    editor.selectionStart = editor.selectionEnd = start + sym.length;
    editor.focus();
    saveCurrentEditorBuffer();
  }

  function bindEvents() {
    byId("onboard-lang-toggle").addEventListener("click", toggleLanguage);
    byId("main-lang-toggle").addEventListener("click", toggleLanguage);

    byId("username-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = byId("username-input");
      var errEl = byId("username-error");
      var name = input.value.trim();
      if (!name) {
        haptic();
        errEl.textContent = t("usernameError");
        input.classList.remove("shake");
        void input.offsetWidth;
        input.classList.add("shake");
        input.focus();
        return;
      }
      haptic();
      errEl.textContent = "";
      state.username = name;
      storageSet(STORAGE_USER, name);
      updateGreeting();
      showScreen("main-app");
    });

    var labCards = document.querySelectorAll("[data-open-lab]");
    for (var i = 0; i < labCards.length; i++) {
      (function (card) {
        card.addEventListener("click", function () {
          switchView(card.getAttribute("data-open-lab"));
        });
      })(labCards[i]);
    }

    var dockItems = document.querySelectorAll(".dock-item");
    for (var d = 0; d < dockItems.length; d++) {
      (function (item) {
        item.addEventListener("click", function () {
          var target = item.getAttribute("data-nav");
          switchView(target);
        });
      })(dockItems[d]);
    }

    byId("lab-back-btn").addEventListener("click", function () {
      switchView("home");
    });

    byId("lab-run-btn").addEventListener("click", function () {
      haptic();
      executeCurrentLab([]);
    });

    byId("sql-schema-btn").disabled = !byId("sql-seed").checked;
    byId("sql-schema-btn").addEventListener("click", function () {
      toggleSchema(this.getAttribute("aria-expanded") !== "true");
    });
    byId("sql-seed").addEventListener("change", function () {
      if (running) stopWorker();
      setSeed(this.checked);
      clearSQLResult();
    });

    byId("lab-clear-btn").addEventListener("click", function () {
      haptic();
      byId("code-editor").value = "";
      saveCurrentEditorBuffer();
    });

    byId("lab-reset-btn").addEventListener("click", function () {
      haptic();
      chooseSample(state.sampleIndex[state.activeLab]);
    });

    byId("samples-bar").addEventListener("click", function (e) {
      if (!e.target.hasAttribute("data-index")) return;
      haptic();
      chooseSample(Number(e.target.getAttribute("data-index")));
    });

    var cssTabs = document.querySelectorAll("[data-css-tab]");
    for (var c = 0; c < cssTabs.length; c++) {
      (function (btn) {
        btn.classList.toggle("active", btn.getAttribute("data-css-tab") === state.cssSubTab);
        btn.addEventListener("click", function () {
          if (state.cssSubTab === btn.getAttribute("data-css-tab")) return;
          haptic();
          rememberEditor();
          state.cssSubTab = btn.getAttribute("data-css-tab");
          scheduleSave();
          for (var k = 0; k < cssTabs.length; k++) {
            cssTabs[k].classList.toggle("active", cssTabs[k] === btn);
          }
          restoreEditor();
          updateLabHeaderLabels();
        });
      })(cssTabs[c]);
    }

    byId("code-editor").addEventListener("input", function () {
      if (running) stopWorker();
      // Keep typing cheap. Read the full text only on an idle pause or navigation.
      clearTimeout(editTimer);
      editTimer = setTimeout(saveCurrentEditorBuffer, 200);
    });

    var symBtns = document.querySelectorAll(".sym-btn");
    for (var s = 0; s < symBtns.length; s++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          insertSymbol(btn.getAttribute("data-sym"));
        });
      })(symBtns[s]);
    }

    byId("input-modal-submit").addEventListener("click", submitInputModal);
    byId("input-modal-cancel").addEventListener("click", function () {
      state.pendingInputs = [];
      byId("input-modal-field").value = "";
      byId("input-modal").classList.remove("open");
    });
    byId("input-modal-field").addEventListener("keydown", function (e) {
      if (e.keyCode === 13) { e.preventDefault(); submitInputModal(); }
    });

    byId("edit-user-btn").addEventListener("click", openEditNameModal);
    byId("edit-name-cancel").addEventListener("click", function () {
      byId("edit-name-modal").classList.remove("open");
    });
    byId("edit-name-save").addEventListener("click", function () {
      var field = byId("edit-name-field");
      var errEl = byId("edit-name-error");
      var val = field.value.trim();
      if (!val) {
        errEl.textContent = t("usernameError");
        return;
      }
      state.username = val;
      storageSet(STORAGE_USER, val);
      byId("edit-name-modal").classList.remove("open");
      updateGreeting();
    });

    window.__handleAndroidBack = function () {
      if (byId("input-modal").classList.contains("open")) {
        state.pendingInputs = [];
        byId("input-modal-field").value = "";
        byId("input-modal").classList.remove("open");
        return true;
      }
      if (byId("edit-name-modal").classList.contains("open")) {
        byId("edit-name-modal").classList.remove("open");
        return true;
      }
      if (state.activeView === "lab") {
        switchView("home");
        return true;
      }
      return false;
    };
  }

  function startWelcomeSequence() {
    byId("welcome-loader-fill").style.width = "100%";
    // Allow the branded first paint. No fixed delay or mandatory animation.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        showScreen(state.username ? "main-app" : "onboarding-screen");
        if (state.username && state.reopen) switchView(state.reopen, true);
        if (state.username && !state.reopen) scheduleSave();
      });
    });
  }

  function saveWorkspace() {
    if (state.activeView === "lab") saveCurrentEditorBuffer();
    flush();
    clearTimeout(clockTimer);
    if (worker) stopWorker();
  }

  function init() {
    var previewMode = getQueryParam("preview");
    var profile = root.getAttribute("data-profile");
    if (/^(low|mid|high)$/.test(profile)) state.profile = profile;
    root.classList.add("profile-" + state.profile);
    var lang = getQueryParam("lang") || storageGet(STORAGE_LANG) || root.getAttribute("data-legacy-lang");
    state.lang = lang === "si" ? "si" : "en";
    state.username = (getQueryParam("name") || storageGet(STORAGE_USER) ||
      root.getAttribute("data-legacy-user") || "").slice(0, 28).trim();
    root.removeAttribute("data-legacy-user");
    initDefaultBuffers();
    applyLanguage();
    bindEvents();
    window.__ndReady = true;

    if (previewMode) {
      var forcedHour = getQueryParam("hour");
      var hNum = forcedHour !== "" ? parseInt(forcedHour, 10) : NaN;
      if (previewMode === "welcome") {
        byId("welcome-loader-fill").style.width = "72%";
        showScreen("welcome-screen", true);
      } else if (previewMode === "onboarding") {
        showScreen("onboarding-screen", true);
      } else {
        if (!state.username) { state.username = "Kasun"; }
        showScreen("main-app", true);
        updateGreeting(hNum);
        if (previewMode !== "home") {
          switchView(previewMode, true);
          if (getQueryParam("run") === "1") { executeCurrentLab([]); }
        }
      }
      return;
    }

    startWelcomeSequence();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) saveWorkspace();
      else clock();
    });
    window.addEventListener("pagehide", saveWorkspace);
    window.addEventListener("pageshow", clock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
