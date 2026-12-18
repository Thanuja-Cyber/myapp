/* ND ICT HUB - Offline Practical Coding Engines (Python, PHP, Pascal)
 * Pure ES5 JavaScript for 100% Android 5.0.2+ WebView compatibility & 1GB RAM speed.
 */
(function (root) {
  var MAX_STEPS = 45000;
  var MAX_CHARS = 262144;
  var MAX_ITEMS = 65536;

  // Check allocations before building large collections or display strings.
  function checkSize(size, max) {
    if (!isFinite(size) || size > max) {
      throw new Error("Workspace limit reached. Use a smaller value or print less output.");
    }
  }

  function bounded(value) {
    if (typeof value === "string") checkSize(value.length, MAX_CHARS);
    return value;
  }

  function safeJoin(parts, sep) {
    var size = Math.max(0, parts.length - 1) * sep.length;
    for (var i = 0; i < parts.length; i++) size += parts[i].length;
    checkSize(size, MAX_CHARS);
    return parts.join(sep);
  }

  function makeOutput() {
    var lines = [], size = 0;
    lines.push = function (line) {
      size += line.length + (lines.length ? 1 : 0);
      checkSize(size, MAX_CHARS);
      return Array.prototype.push.call(lines, line);
    };
    return lines;
  }

  function makeInputInterrupt(promptText) {
    return { __needInput: true, prompt: promptText || "Enter value:" };
  }

  function formatError(err, defaultMsg) {
    if (err && err.__needInput) { throw err; }
    if (typeof err === "string") { return err; }
    if (err && err.message) { return err.message; }
    return defaultMsg || "Runtime Error";
  }

  function isNumericStr(s) {
    return typeof s === "string" && s.trim() !== "" && !isNaN(Number(s));
  }

  /* =========================================================
     1. PYTHON 3 SUBSET INTERPRETER
     ========================================================= */
  function runPython(code, inputs) {
    var inputList = inputs ? inputs.slice() : [];
    var inputIndex = 0;
    var output = makeOutput();
    var stepCount = 0;

    function tick(line) {
      stepCount++;
      if (stepCount > MAX_STEPS) {
        throw new Error("Execution stopped: Maximum step limit reached (possible infinite loop at line " + line + ").");
      }
    }

    function pyStr(val) {
      if (val === null || val === undefined) { return "None"; }
      if (val === true) { return "True"; }
      if (val === false) { return "False"; }
      if (typeof val === "number") { return String(val); }
      if (typeof val === "string") { return val; }
      if (val && val.__pyTuple) {
        return "(" + safeJoin(val.items.map(pyRepr), ", ") + (val.items.length === 1 ? "," : "") + ")";
      }
      if (Array.isArray(val)) {
        return "[" + safeJoin(val.map(pyRepr), ", ") + "]";
      }
      if (typeof val === "object") {
        var parts = [];
        for (var k in val) {
          if (Object.prototype.hasOwnProperty.call(val, k)) {
            parts.push(pyRepr(k) + ": " + pyRepr(val[k]));
          }
        }
        return "{" + safeJoin(parts, ", ") + "}";
      }
      return String(val);
    }

    function pyRepr(val) {
      if (typeof val === "string") { return "'" + val.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'"; }
      return pyStr(val);
    }

    function pyBool(val) {
      if (val === null || val === undefined || val === false || val === 0 || val === "") { return false; }
      if (Array.isArray(val)) { return val.length > 0; }
      if (val && val.__pyTuple) { return val.items.length > 0; }
      if (typeof val === "object") {
        for (var k in val) {
          if (Object.prototype.hasOwnProperty.call(val, k)) { return true; }
        }
        return false;
      }
      return true;
    }

    function tokenizePyExpr(src, lineNum) {
      var tokens = [];
      var i = 0;
      var len = src.length;
      while (i < len) {
        var ch = src.charAt(i);
        if (ch === " " || ch === "\t" || ch === "\r") { i++; continue; }
        if (ch === "#") { break; }
        if (ch === "'" || ch === '"') {
          var quote = ch;
          i++;
          var str = "";
          var closed = false;
          while (i < len) {
            var c = src.charAt(i);
            if (c === "\\") {
              i++;
              var esc = src.charAt(i);
              if (esc === "n") { str += "\n"; }
              else if (esc === "t") { str += "\t"; }
              else if (esc === "r") { str += "\r"; }
              else { str += esc; }
              i++;
            } else if (c === quote) {
              closed = true;
              i++;
              break;
            } else {
              str += c;
              i++;
            }
          }
          if (!closed) { throw new Error("SyntaxError at line " + lineNum + ": Unterminated string literal"); }
          tokens.push({ type: "str", val: str });
          continue;
        }
        if (/[0-9]/.test(ch) || (ch === "." && i + 1 < len && /[0-9]/.test(src.charAt(i + 1)))) {
          var numStr = "";
          var hasDot = false;
          while (i < len && (/[0-9]/.test(src.charAt(i)) || (src.charAt(i) === "." && !hasDot))) {
            if (src.charAt(i) === ".") { hasDot = true; }
            numStr += src.charAt(i);
            i++;
          }
          tokens.push({ type: "num", val: Number(numStr) });
          continue;
        }
        if (/[a-zA-Z_]/.test(ch)) {
          var id = "";
          while (i < len && /[a-zA-Z0-9_]/.test(src.charAt(i))) {
            id += src.charAt(i);
            i++;
          }
          tokens.push({ type: "id", val: id });
          continue;
        }
        var two = src.substr(i, 2);
        if (two === "**" || two === "//" || two === "==" || two === "!=" || two === "<=" || two === ">=") {
          tokens.push({ type: "op", val: two });
          i += 2;
          continue;
        }
        if ("+-*/%<>()[]{},:.".indexOf(ch) !== -1) {
          tokens.push({ type: "op", val: ch });
          i++;
          continue;
        }
        throw new Error("SyntaxError at line " + lineNum + ": Unexpected character '" + ch + "'");
      }
      return tokens;
    }

    function parsePyBlocks(rawCode) {
      var lines = rawCode.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
      var parsedLines = [];
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var expanded = line.replace(/\t/g, "    ");
        var stripped = expanded.replace(/^\s+/, "");
        if (stripped === "" || stripped.charAt(0) === "#") { continue; }
        var indent = expanded.length - stripped.length;
        parsedLines.push({ indent: indent, text: stripped, line: i + 1 });
      }

      var idx = 0;
      function parseBlock(expectedIndent) {
        var stmts = [];
        while (idx < parsedLines.length) {
          var cur = parsedLines[idx];
          if (cur.indent < expectedIndent) { break; }
          if (cur.indent > expectedIndent) {
            throw new Error("IndentationError at line " + cur.line + ": unexpected indent");
          }
          idx++;
          var txt = cur.text;
          if (/^pass(\s*#.*)?$/.test(txt)) {
            stmts.push({ type: "pass", line: cur.line });
          } else if (/^break(\s*#.*)?$/.test(txt)) {
            stmts.push({ type: "break", line: cur.line });
          } else if (/^continue(\s*#.*)?$/.test(txt)) {
            stmts.push({ type: "continue", line: cur.line });
          } else if (/^return(\s+.*)?$/.test(txt)) {
            var rExpr = txt.replace(/^return\s*/, "");
            stmts.push({ type: "return", expr: rExpr, line: cur.line });
          } else if (/^import\s+/.test(txt)) {
            stmts.push({ type: "import", mod: txt.replace(/^import\s+/, "").trim(), line: cur.line });
          } else if (/^if\s+/.test(txt)) {
            var ifCond = stripTrailingColon(txt.slice(2), cur.line);
            var ifBody = parseChildBlock(expectedIndent, cur.line);
            var elifs = [];
            var elseBody = null;
            while (idx < parsedLines.length && parsedLines[idx].indent === expectedIndent && /^elif\s+/.test(parsedLines[idx].text)) {
              var eCur = parsedLines[idx++];
              var eCond = stripTrailingColon(eCur.text.slice(4), eCur.line);
              var eBody = parseChildBlock(expectedIndent, eCur.line);
              elifs.push({ cond: eCond, body: eBody, line: eCur.line });
            }
            if (idx < parsedLines.length && parsedLines[idx].indent === expectedIndent && /^else\s*:/.test(parsedLines[idx].text)) {
              var elCur = parsedLines[idx++];
              elseBody = parseChildBlock(expectedIndent, elCur.line);
            }
            stmts.push({ type: "if", cond: ifCond, body: ifBody, elifs: elifs, elseBody: elseBody, line: cur.line });
          } else if (/^while\s+/.test(txt)) {
            var wCond = stripTrailingColon(txt.slice(5), cur.line);
            var wBody = parseChildBlock(expectedIndent, cur.line);
            stmts.push({ type: "while", cond: wCond, body: wBody, line: cur.line });
          } else if (/^for\s+/.test(txt)) {
            var fHeader = stripTrailingColon(txt.slice(3), cur.line);
            var inPos = findTopLevelIn(fHeader);
            if (inPos === -1) { throw new Error("SyntaxError at line " + cur.line + ": Invalid for loop"); }
            var targetStr = fHeader.slice(0, inPos).trim();
            var iterStr = fHeader.slice(inPos + 4).trim();
            var fBody = parseChildBlock(expectedIndent, cur.line);
            stmts.push({ type: "for", target: targetStr, iter: iterStr, body: fBody, line: cur.line });
          } else if (/^def\s+/.test(txt)) {
            var defHeader = stripTrailingColon(txt.slice(3), cur.line);
            var m = defHeader.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*\((.*)\)$/);
            if (!m) { throw new Error("SyntaxError at line " + cur.line + ": Invalid function definition"); }
            var params = m[2].trim() === "" ? [] : splitTopLevel(m[2], ",").map(function (p) { return p.trim(); });
            var dBody = parseChildBlock(expectedIndent, cur.line);
            stmts.push({ type: "def", name: m[1], params: params, body: dBody, line: cur.line });
          } else {
            stmts.push({ type: "stmt", text: txt, line: cur.line });
          }
        }
        return stmts;
      }

      function parseChildBlock(parentIndent, lineNum) {
        if (idx >= parsedLines.length || parsedLines[idx].indent <= parentIndent) {
          throw new Error("IndentationError at line " + lineNum + ": expected an indented block");
        }
        return parseBlock(parsedLines[idx].indent);
      }

      function stripTrailingColon(str, lineNum) {
        var s = stripComment(str).trim();
        if (s.charAt(s.length - 1) !== ":") {
          throw new Error("SyntaxError at line " + lineNum + ": expected ':'");
        }
        return s.slice(0, -1).trim();
      }

      return parseBlock(parsedLines.length > 0 ? parsedLines[0].indent : 0);
    }

    function stripComment(s) {
      var inS = false, q = "";
      for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        if (inS) {
          if (c === "\\") { i++; continue; }
          if (c === q) { inS = false; }
        } else {
          if (c === "'" || c === '"') { inS = true; q = c; }
          else if (c === "#") { return s.slice(0, i); }
        }
      }
      return s;
    }

    function splitTopLevel(s, sep) {
      var res = [];
      var depth = 0, inS = false, q = "", last = 0;
      for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        if (inS) {
          if (c === "\\") { i++; continue; }
          if (c === q) { inS = false; }
        } else {
          if (c === "'" || c === '"') { inS = true; q = c; }
          else if (c === "(" || c === "[" || c === "{") { depth++; }
          else if (c === ")" || c === "]" || c === "}") { depth--; }
          else if (depth === 0 && s.substr(i, sep.length) === sep) {
            res.push(s.slice(last, i));
            last = i + sep.length;
            i += sep.length - 1;
          }
        }
      }
      res.push(s.slice(last));
      return res;
    }

    function findTopLevelIn(s) {
      var depth = 0, inS = false, q = "";
      for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        if (inS) {
          if (c === "\\") { i++; continue; }
          if (c === q) { inS = false; }
        } else {
          if (c === "'" || c === '"') { inS = true; q = c; }
          else if (c === "(" || c === "[" || c === "{") { depth++; }
          else if (c === ")" || c === "]" || c === "}") { depth--; }
          else if (depth === 0 && /\s+in\s+/.test(s.slice(i))) {
            var m = s.slice(i).match(/^\s+in\s+/);
            if (m) { return i; }
          }
        }
      }
      return -1;
    }

    function evalPyExpr(exprStr, env, lineNum) {
      var tokens = tokenizePyExpr(exprStr, lineNum);
      var pos = 0;

      function peek() { return pos < tokens.length ? tokens[pos] : null; }
      function next() { return tokens[pos++]; }
      function matchOp(v) {
        var t = peek();
        if (t && t.type === "op" && t.val === v) { pos++; return true; }
        return false;
      }
      function matchId(v) {
        var t = peek();
        if (t && t.type === "id" && t.val === v) { pos++; return true; }
        return false;
      }

      function parseOr() {
        var left = parseAnd();
        while (matchId("or")) {
          var right = parseAnd();
          left = pyBool(left) ? left : right;
        }
        return left;
      }

      function parseAnd() {
        var left = parseNot();
        while (matchId("and")) {
          var right = parseNot();
          left = pyBool(left) ? right : left;
        }
        return left;
      }

      function parseNot() {
        if (matchId("not")) { return !pyBool(parseNot()); }
        return parseCompare();
      }

      function parseCompare() {
        var left = parseAdd();
        while (peek()) {
          var t = peek();
          if (t.type === "op" && (t.val === "==" || t.val === "!=" || t.val === "<" || t.val === "<=" || t.val === ">" || t.val === ">=")) {
            var op = next().val;
            var right = parseAdd();
            if (op === "==") { left = (left === right); }
            else if (op === "!=") { left = (left !== right); }
            else if (op === "<") { left = (left < right); }
            else if (op === "<=") { left = (left <= right); }
            else if (op === ">") { left = (left > right); }
            else if (op === ">=") { left = (left >= right); }
          } else if (t.type === "id" && t.val === "in") {
            next();
            var container = parseAdd();
            if (typeof container === "string") { left = container.indexOf(String(left)) !== -1; }
            else if (Array.isArray(container)) { left = container.indexOf(left) !== -1; }
            else if (container && typeof container === "object") { left = Object.prototype.hasOwnProperty.call(container, String(left)); }
            else { left = false; }
          } else {
            break;
          }
        }
        return left;
      }

      function parseAdd() {
        var left = parseMul();
        while (peek() && peek().type === "op" && (peek().val === "+" || peek().val === "-")) {
          var op = next().val;
          var right = parseMul();
          if (op === "+") {
            if (Array.isArray(left) && Array.isArray(right)) { checkSize(left.length + right.length, MAX_ITEMS); left = left.concat(right); }
            else { left = bounded(left + right); }
          } else {
            left = left - right;
          }
        }
        return left;
      }

      function parseMul() {
        var left = parseUnary();
        while (peek() && peek().type === "op" && (peek().val === "*" || peek().val === "/" || peek().val === "//" || peek().val === "%")) {
          var op = next().val;
          var right = parseUnary();
          if (op === "*") {
            if (typeof left === "string" && typeof right === "number") {
              checkSize(Math.max(1, left.length) * Math.ceil(right), MAX_CHARS);
              var rep = "";
              for (var r = 0; r < right; r++) { rep += left; }
              left = rep;
            } else {
              left = left * right;
            }
          } else if (op === "/") {
            if (right === 0) { throw new Error("ZeroDivisionError at line " + lineNum); }
            left = left / right;
          } else if (op === "//") {
            if (right === 0) { throw new Error("ZeroDivisionError at line " + lineNum); }
            left = Math.floor(left / right);
          } else {
            if (right === 0) { throw new Error("ZeroDivisionError at line " + lineNum); }
            left = ((left % right) + right) % right;
          }
        }
        return left;
      }

      function parseUnary() {
        if (matchOp("-")) { return -parseUnary(); }
        if (matchOp("+")) { return +parseUnary(); }
        return parsePow();
      }

      function parsePow() {
        var left = parsePostfix();
        if (matchOp("**")) {
          var right = parseUnary();
          return Math.pow(left, right);
        }
        return left;
      }

      function parsePostfix() {
        var obj = parsePrimary();
        while (peek()) {
          if (matchOp("(")) {
            var args = [];
            if (!matchOp(")")) {
              do {
                args.push(parseOr());
              } while (matchOp(","));
              if (!matchOp(")")) { throw new Error("SyntaxError at line " + lineNum + ": expected ')'"); }
            }
            obj = callPyFunc(obj, args, lineNum);
          } else if (matchOp("[")) {
            var idxVal = parseOr();
            if (!matchOp("]")) { throw new Error("SyntaxError at line " + lineNum + ": expected ']'"); }
            if (typeof obj === "string" || Array.isArray(obj)) {
              var i = idxVal < 0 ? obj.length + idxVal : idxVal;
              if (i < 0 || i >= obj.length) { throw new Error("IndexError at line " + lineNum); }
              obj = typeof obj === "string" ? obj.charAt(i) : obj[i];
            } else if (obj && typeof obj === "object") {
              obj = obj[String(idxVal)];
            } else {
              throw new Error("TypeError at line " + lineNum + ": object is not subscriptable");
            }
          } else if (matchOp(".")) {
            var propTok = next();
            if (!propTok || propTok.type !== "id") { throw new Error("SyntaxError at line " + lineNum); }
            var propName = propTok.val;
            if (matchOp("(")) {
              var mArgs = [];
              if (!matchOp(")")) {
                do { mArgs.push(parseOr()); } while (matchOp(","));
                if (!matchOp(")")) { throw new Error("SyntaxError at line " + lineNum); }
              }
              obj = callPyMethod(obj, propName, mArgs, lineNum);
            } else if (obj && typeof obj === "object") {
              obj = obj[propName];
            } else {
              throw new Error("AttributeError at line " + lineNum + ": '" + propName + "'");
            }
          } else {
            break;
          }
        }
        return obj;
      }

      function parsePrimary() {
        var t = next();
        if (!t) { throw new Error("SyntaxError at line " + lineNum + ": Unexpected end of expression"); }
        if (t.type === "num" || t.type === "str") { return t.val; }
        if (t.type === "id") {
          if (t.val === "True") { return true; }
          if (t.val === "False") { return false; }
          if (t.val === "None") { return null; }
          var val = lookupEnv(env, t.val);
          if (val === undefined) {
            throw new Error("NameError at line " + lineNum + ": name '" + t.val + "' is not defined");
          }
          return val;
        }
        if (t.type === "op" && t.val === "(") {
          if (matchOp(")")) { return { __pyTuple: true, items: [] }; }
          var first = parseOr();
          if (matchOp(",")) {
            var tupleItems = [first];
            if (!matchOp(")")) {
              do { tupleItems.push(parseOr()); } while (matchOp(","));
              if (!matchOp(")")) { throw new Error("SyntaxError at line " + lineNum); }
            }
            return { __pyTuple: true, items: tupleItems };
          }
          if (!matchOp(")")) { throw new Error("SyntaxError at line " + lineNum + ": expected ')'"); }
          return first;
        }
        if (t.type === "op" && t.val === "[") {
          var arr = [];
          if (!matchOp("]")) {
            do {
              if (peek() && peek().type === "op" && peek().val === "]") { break; }
              arr.push(parseOr());
            } while (matchOp(","));
            if (!matchOp("]")) { throw new Error("SyntaxError at line " + lineNum + ": expected ']'"); }
          }
          return arr;
        }
        if (t.type === "op" && t.val === "{") {
          var dict = {};
          if (!matchOp("}")) {
            do {
              if (peek() && peek().type === "op" && peek().val === "}") { break; }
              var k = parseOr();
              if (!matchOp(":")) { throw new Error("SyntaxError at line " + lineNum + ": expected ':'"); }
              var v = parseOr();
              dict[String(k)] = v;
            } while (matchOp(","));
            if (!matchOp("}")) { throw new Error("SyntaxError at line " + lineNum + ": expected '}'"); }
          }
          return dict;
        }
        throw new Error("SyntaxError at line " + lineNum + ": Unexpected token '" + t.val + "'");
      }

      var result = parseOr();
      if (pos < tokens.length) {
        throw new Error("SyntaxError at line " + lineNum + ": Unexpected token '" + tokens[pos].val + "'");
      }
      return result;
    }

    function callPyMethod(obj, method, args, lineNum) {
      if (Array.isArray(obj)) {
        if (method === "append") { obj.push(args[0]); return null; }
        if (method === "pop") { return args.length ? obj.splice(args[0], 1)[0] : obj.pop(); }
        if (method === "sort") { obj.sort(function (a, b) { return a < b ? -1 : (a > b ? 1 : 0); }); return null; }
        if (method === "reverse") { obj.reverse(); return null; }
      }
      if (typeof obj === "string") {
        if (method === "upper") { return obj.toUpperCase(); }
        if (method === "lower") { return obj.toLowerCase(); }
        if (method === "strip") { return obj.trim(); }
        if (method === "split") { return args.length ? obj.split(String(args[0])) : obj.trim().split(/\s+/); }
        if (method === "join") { return safeJoin(args[0].map(pyStr), obj); }
        if (method === "replace") { return safeJoin(obj.split(String(args[0])), String(args[1])); }
      }
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        if (method === "keys") { return Object.keys(obj); }
        if (method === "values") {
          var vals = [];
          for (var k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k)) { vals.push(obj[k]); } }
          return vals;
        }
      }
      throw new Error("AttributeError at line " + lineNum + ": method '" + method + "' not supported");
    }

    function callPyFunc(fn, args, lineNum) {
      if (fn && fn.__pyBuiltin) { return fn.fn(args, lineNum); }
      if (fn && fn.__pyUserFunc) {
        var localEnv = { __parent: fn.env, __vars: {} };
        for (var i = 0; i < fn.params.length; i++) {
          var p = fn.params[i];
          var eqPos = p.indexOf("=");
          var pName = eqPos === -1 ? p : p.slice(0, eqPos).trim();
          if (i < args.length) {
            localEnv.__vars[pName] = args[i];
          } else if (eqPos !== -1) {
            localEnv.__vars[pName] = evalPyExpr(p.slice(eqPos + 1).trim(), fn.env, fn.line);
          } else {
            throw new Error("TypeError at line " + lineNum + ": missing required argument '" + pName + "'");
          }
        }
        var res = execPyBlock(fn.body, localEnv);
        if (res && res.__signal === "return") { return res.value; }
        return null;
      }
      throw new Error("TypeError at line " + lineNum + ": object is not callable");
    }

    function lookupEnv(env, name) {
      var cur = env;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.__vars, name)) { return cur.__vars[name]; }
        cur = cur.__parent;
      }
      return undefined;
    }

    function setEnv(env, name, val) {
      env.__vars[name] = val;
    }

    function createGlobalEnv() {
      var g = { __parent: null, __vars: {} };
      function b(fn) { return { __pyBuiltin: true, fn: fn }; }
      g.__vars.print = b(function (args) {
        var line = safeJoin(args.map(pyStr), " ");
        output.push(line);
        return null;
      });
      g.__vars.input = b(function (args) {
        var promptTxt = args.length > 0 ? pyStr(args[0]) : "Enter input:";
        if (inputIndex < inputList.length) {
          var val = inputList[inputIndex++];
          output.push((promptTxt ? promptTxt + " " : "") + val);
          return val;
        }
        throw makeInputInterrupt(promptTxt);
      });
      g.__vars.range = b(function (args, lineNum) {
        var start = 0, stop = 0, step = 1;
        if (args.length === 1) { stop = args[0]; }
        else if (args.length === 2) { start = args[0]; stop = args[1]; }
        else if (args.length >= 3) { start = args[0]; stop = args[1]; step = args[2]; }
        if (step === 0) { throw new Error("ValueError at line " + lineNum + ": range() arg 3 must not be zero"); }
        if (![start, stop, step].every(function (n) {
          return typeof n === "number" && Math.floor(n) === n && Math.abs(n) <= 9007199254740991;
        })) throw new Error("range() needs finite integers");
        var length = Math.max(0, Math.ceil((stop - start) / step));
        checkSize(length, MAX_ITEMS);
        var arr = new Array(length);
        for (var i = 0; i < length; i++) arr[i] = start + i * step;
        return arr;
      });
      g.__vars.len = b(function (args) {
        var x = args[0];
        if (typeof x === "string" || Array.isArray(x)) { return x.length; }
        if (x && x.__pyTuple) { return x.items.length; }
        if (x && typeof x === "object") { return Object.keys(x).length; }
        return 0;
      });
      g.__vars.int = b(function (args, lineNum) {
        var n = parseInt(args[0], 10);
        if (isNaN(n)) { throw new Error("ValueError at line " + lineNum + ": invalid literal for int()"); }
        return n;
      });
      g.__vars.float = b(function (args, lineNum) {
        var n = parseFloat(args[0]);
        if (isNaN(n)) { throw new Error("ValueError at line " + lineNum + ": could not convert to float"); }
        return n;
      });
      g.__vars.str = b(function (args) { return args.length ? pyStr(args[0]) : ""; });
      g.__vars.bool = b(function (args) { return pyBool(args[0]); });
      g.__vars.abs = b(function (args) { return Math.abs(args[0]); });
      g.__vars.round = b(function (args) {
        var p = args.length > 1 ? Math.pow(10, args[1]) : 1;
        return Math.round(args[0] * p) / p;
      });
      g.__vars.min = b(function (args) {
        var list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.min.apply(null, list);
      });
      g.__vars.max = b(function (args) {
        var list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.max.apply(null, list);
      });
      g.__vars.sum = b(function (args) {
        var s = 0;
        for (var i = 0; i < args[0].length; i++) { s += args[0][i]; }
        return s;
      });
      g.__vars.sorted = b(function (args) {
        return args[0].slice().sort(function (a, b2) { return a < b2 ? -1 : (a > b2 ? 1 : 0); });
      });
      g.__vars.type = b(function (args) {
        var x = args[0];
        if (typeof x === "boolean") { return "<class 'bool'>"; }
        if (typeof x === "number") { return Math.floor(x) === x ? "<class 'int'>" : "<class 'float'>"; }
        if (typeof x === "string") { return "<class 'str'>"; }
        if (Array.isArray(x)) { return "<class 'list'>"; }
        if (x === null) { return "<class 'NoneType'>"; }
        return "<class 'dict'>";
      });
      return g;
    }

    function execPyBlock(stmts, env) {
      for (var i = 0; i < stmts.length; i++) {
        var st = stmts[i];
        tick(st.line);
        if (st.type === "pass") { continue; }
        if (st.type === "break") { return { __signal: "break" }; }
        if (st.type === "continue") { return { __signal: "continue" }; }
        if (st.type === "return") {
          var rv = st.expr ? evalPyExpr(st.expr, env, st.line) : null;
          return { __signal: "return", value: rv };
        }
        if (st.type === "import") {
          if (st.mod === "math") {
            setEnv(env, "math", {
              pi: Math.PI,
              e: Math.E,
              sqrt: { __pyBuiltin: true, fn: function (a) { return Math.sqrt(a[0]); } },
              pow: { __pyBuiltin: true, fn: function (a) { return Math.pow(a[0], a[1]); } },
              floor: { __pyBuiltin: true, fn: function (a) { return Math.floor(a[0]); } },
              ceil: { __pyBuiltin: true, fn: function (a) { return Math.ceil(a[0]); } }
            });
          }
          continue;
        }
        if (st.type === "def") {
          setEnv(env, st.name, { __pyUserFunc: true, params: st.params, body: st.body, env: env, line: st.line });
          continue;
        }
        if (st.type === "if") {
          var matched = false;
          if (pyBool(evalPyExpr(st.cond, env, st.line))) {
            var r1 = execPyBlock(st.body, env);
            if (r1) { return r1; }
            matched = true;
          } else {
            for (var e = 0; e < st.elifs.length; e++) {
              if (pyBool(evalPyExpr(st.elifs[e].cond, env, st.elifs[e].line))) {
                var r2 = execPyBlock(st.elifs[e].body, env);
                if (r2) { return r2; }
                matched = true;
                break;
              }
            }
          }
          if (!matched && st.elseBody) {
            var r3 = execPyBlock(st.elseBody, env);
            if (r3) { return r3; }
          }
          continue;
        }
        if (st.type === "while") {
          while (pyBool(evalPyExpr(st.cond, env, st.line))) {
            tick(st.line);
            var wr = execPyBlock(st.body, env);
            if (wr) {
              if (wr.__signal === "break") { break; }
              if (wr.__signal === "return") { return wr; }
            }
          }
          continue;
        }
        if (st.type === "for") {
          var iterable = evalPyExpr(st.iter, env, st.line);
          var items = typeof iterable === "string" ? iterable.split("") : (iterable && iterable.__pyTuple ? iterable.items : iterable);
          if (!Array.isArray(items)) { throw new Error("TypeError at line " + st.line + ": object is not iterable"); }
          for (var k = 0; k < items.length; k++) {
            tick(st.line);
            setEnv(env, st.target, items[k]);
            var fr = execPyBlock(st.body, env);
            if (fr) {
              if (fr.__signal === "break") { break; }
              if (fr.__signal === "return") { return fr; }
            }
          }
          continue;
        }
        if (st.type === "stmt") {
          execPySimpleStmt(stripComment(st.text).trim(), env, st.line);
        }
      }
      return null;
    }

    function execPySimpleStmt(txt, env, lineNum) {
      var aug = txt.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
      if (aug) {
        var curVal = lookupEnv(env, aug[1]);
        if (curVal === undefined) { throw new Error("NameError at line " + lineNum + ": '" + aug[1] + "' not defined"); }
        var rhs = evalPyExpr(aug[3], env, lineNum);
        if (aug[2] === "+=") { setEnv(env, aug[1], bounded(curVal + rhs)); }
        else if (aug[2] === "-=") { setEnv(env, aug[1], curVal - rhs); }
        else if (aug[2] === "*=") { setEnv(env, aug[1], curVal * rhs); }
        else if (aug[2] === "/=") { setEnv(env, aug[1], curVal / rhs); }
        return;
      }
      var eqIdx = findTopLevelAssign(txt);
      if (eqIdx !== -1) {
        var lhs = txt.slice(0, eqIdx).trim();
        var rhsExpr = txt.slice(eqIdx + 1).trim();
        var val = evalPyExpr(rhsExpr, env, lineNum);
        var idxMatch = lhs.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\[(.+)\]$/);
        if (idxMatch) {
          var arr = lookupEnv(env, idxMatch[1]);
          var key = evalPyExpr(idxMatch[2], env, lineNum);
          arr[key] = val;
        } else {
          setEnv(env, lhs, val);
        }
        return;
      }
      evalPyExpr(txt, env, lineNum);
    }

    function findTopLevelAssign(s) {
      var depth = 0, inS = false, q = "";
      for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        if (inS) {
          if (c === "\\") { i++; continue; }
          if (c === q) { inS = false; }
        } else {
          if (c === "'" || c === '"') { inS = true; q = c; }
          else if (c === "(" || c === "[" || c === "{") { depth++; }
          else if (c === ")" || c === "]" || c === "}") { depth--; }
          else if (depth === 0 && c === "=") {
            var prev = i > 0 ? s.charAt(i - 1) : "";
            var nxt = i + 1 < s.length ? s.charAt(i + 1) : "";
            if (prev !== "=" && prev !== "!" && prev !== "<" && prev !== ">" && nxt !== "=") {
              return i;
            }
          }
        }
      }
      return -1;
    }

    var ast = parsePyBlocks(code);
    var globalEnv = createGlobalEnv();
    execPyBlock(ast, globalEnv);
    return output.join("\n");
  }

  /* =========================================================
     2. PHP 8 SUBSET INTERPRETER
     ========================================================= */
  function runPHP(code) {
    var out = "";
    var stepCount = 0;
    var globalVars = {};
    var functions = {};

    function tick() {
      stepCount++;
      if (stepCount > MAX_STEPS) {
        throw new Error("PHP Fatal error: Maximum execution steps exceeded (possible infinite loop).");
      }
    }

    function phpStr(v) {
      if (v === null || v === undefined || v === false) { return ""; }
      if (v === true) { return "1"; }
      if (typeof v === "object") { return "Array"; }
      return String(v);
    }

    function phpBool(v) {
      if (v === null || v === undefined || v === false || v === 0 || v === "" || v === "0") { return false; }
      if (v && v.__phpArr) { return v.keys.length > 0; }
      return true;
    }

    function makePhpArray() {
      return { __phpArr: true, map: {}, keys: [], nextIdx: 0 };
    }

    function phpArrSet(arr, k, v) {
      if (k === null || k === undefined) {
        k = arr.nextIdx++;
      } else if (typeof k === "number" && Math.floor(k) === k && k >= arr.nextIdx) {
        arr.nextIdx = k + 1;
      }
      var sk = String(k);
      if (arr.keys.indexOf(sk) === -1) { arr.keys.push(sk); }
      arr.map[sk] = v;
    }

    function phpArrGet(arr, k) {
      var sk = String(k);
      return Object.prototype.hasOwnProperty.call(arr.map, sk) ? arr.map[sk] : null;
    }

    function tokenizePHP(src) {
      var tokens = [];
      var i = 0, len = src.length;
      while (i < len) {
        var ch = src.charAt(i);
        if (/\s/.test(ch)) { i++; continue; }
        if (src.substr(i, 2) === "//" || ch === "#") {
          while (i < len && src.charAt(i) !== "\n") { i++; }
          continue;
        }
        if (src.substr(i, 2) === "/*") {
          i += 2;
          while (i < len && src.substr(i, 2) !== "*/") { i++; }
          i += 2;
          continue;
        }
        if (ch === "'" || ch === '"') {
          var q = ch;
          i++;
          var val = "";
          while (i < len) {
            var c = src.charAt(i);
            if (c === "\\") {
              i++;
              var e = src.charAt(i);
              if (e === "n") { val += "\n"; }
              else if (e === "t") { val += "\t"; }
              else if (e === "r") { val += "\r"; }
              else { val += e; }
              i++;
            } else if (c === q) {
              i++;
              break;
            } else {
              val += c;
              i++;
            }
          }
          tokens.push({ type: q === '"' ? "dstr" : "sstr", val: val });
          continue;
        }
        if (ch === "$") {
          i++;
          var vname = "";
          while (i < len && /[a-zA-Z0-9_]/.test(src.charAt(i))) { vname += src.charAt(i++); }
          if (!vname) { throw new Error("PHP Parse error: expected variable name after '$'"); }
          tokens.push({ type: "var", val: vname });
          continue;
        }
        if (/[0-9]/.test(ch)) {
          var nstr = "";
          var dot = false;
          while (i < len && (/[0-9]/.test(src.charAt(i)) || (src.charAt(i) === "." && !dot && /[0-9]/.test(src.charAt(i + 1))))) {
            if (src.charAt(i) === ".") { dot = true; }
            nstr += src.charAt(i++);
          }
          tokens.push({ type: "num", val: Number(nstr) });
          continue;
        }
        if (/[a-zA-Z_]/.test(ch)) {
          var id = "";
          while (i < len && /[a-zA-Z0-9_]/.test(src.charAt(i))) { id += src.charAt(i++); }
          tokens.push({ type: "id", val: id });
          continue;
        }
        var three = src.substr(i, 3);
        if (three === "===" || three === "!==") {
          tokens.push({ type: "op", val: three }); i += 3; continue;
        }
        var two = src.substr(i, 2);
        if (two === "==" || two === "!=" || two === "<=" || two === ">=" || two === "&&" || two === "||" ||
            two === "++" || two === "--" || two === "+=" || two === "-=" || two === "*=" || two === "/=" ||
            two === ".=" || two === "=>" || two === "**") {
          tokens.push({ type: "op", val: two }); i += 2; continue;
        }
        if ("+-*/%<>=!.,;:(){}[]?".indexOf(ch) !== -1) {
          tokens.push({ type: "op", val: ch }); i++; continue;
        }
        throw new Error("PHP Parse error: Unexpected character '" + ch + "'");
      }
      return tokens;
    }

    function executePHPTokens(tokens) {
      var pos = 0;

      function peek() { return pos < tokens.length ? tokens[pos] : null; }
      function next() { return tokens[pos++]; }
      function matchOp(v) { var t = peek(); if (t && t.type === "op" && t.val === v) { pos++; return true; } return false; }
      function matchId(v) { var t = peek(); if (t && t.type === "id" && t.val.toLowerCase() === v) { pos++; return true; } return false; }
      function expectOp(v) {
        if (!matchOp(v)) {
          var got = peek() ? peek().val : "EOF";
          throw new Error("PHP Parse error: expected '" + v + "', got '" + got + "'");
        }
      }

      function interpolate(str, scope) {
        return str.replace(/\$([a-zA-Z_][a-zA-Z0-9_]*)/g, function (_, name) {
          return Object.prototype.hasOwnProperty.call(scope, name) ? phpStr(scope[name]) : "";
        });
      }

      function runBlock(scope) {
        while (peek() && !(peek().type === "op" && peek().val === "}")) {
          var res = runStmt(scope);
          if (res) { return res; }
        }
        return null;
      }

      function runStmt(scope) {
        tick();
        var t = peek();
        if (!t) { return null; }
        if (matchOp(";")) { return null; }
        if (matchOp("{")) {
          var br = runBlock(scope);
          expectOp("}");
          return br;
        }
        if (matchId("echo") || matchId("print")) {
          do {
            out = bounded(out + phpStr(evalExpr(scope)));
          } while (matchOp(","));
          matchOp(";");
          return null;
        }
        if (matchId("return")) {
          var rv = (peek() && peek().val === ";") ? null : evalExpr(scope);
          matchOp(";");
          return { __signal: "return", value: rv };
        }
        if (matchId("break")) { matchOp(";"); return { __signal: "break" }; }
        if (matchId("continue")) { matchOp(";"); return { __signal: "continue" }; }
        if (matchId("function")) {
          var fname = next().val.toLowerCase();
          expectOp("(");
          var params = [];
          if (!matchOp(")")) {
            do {
              var pTok = next();
              var defVal = undefined;
              if (matchOp("=")) { defVal = evalExpr(scope); }
              params.push({ name: pTok.val, def: defVal });
            } while (matchOp(","));
            expectOp(")");
          }
          expectOp("{");
          var bodyStart = pos;
          var depth = 1;
          while (pos < tokens.length && depth > 0) {
            if (tokens[pos].type === "op" && tokens[pos].val === "{") { depth++; }
            else if (tokens[pos].type === "op" && tokens[pos].val === "}") { depth--; }
            if (depth > 0) { pos++; }
          }
          var bodyTokens = tokens.slice(bodyStart, pos);
          expectOp("}");
          functions[fname] = { params: params, tokens: bodyTokens };
          return null;
        }
        if (matchId("if")) {
          expectOp("(");
          var cond = evalExpr(scope);
          expectOp(")");
          var handled = false;
          var res = null;
          if (phpBool(cond)) {
            res = runStmt(scope);
            handled = true;
          } else {
            skipStmt();
          }
          while (matchId("elseif") || (peek() && peek().type === "id" && peek().val.toLowerCase() === "else" && tokens[pos + 1] && tokens[pos + 1].type === "id" && tokens[pos + 1].val.toLowerCase() === "if")) {
            if (peek().val.toLowerCase() === "else") { next(); next(); }
            expectOp("(");
            if (!handled) {
              var ec = evalExpr(scope);
              expectOp(")");
              if (phpBool(ec)) { res = runStmt(scope); handled = true; }
              else { skipStmt(); }
            } else {
              skipParenExpr();
              skipStmt();
            }
          }
          if (matchId("else")) {
            if (!handled) { res = runStmt(scope); }
            else { skipStmt(); }
          }
          return res;
        }
        if (matchId("while")) {
          var condStart = pos;
          expectOp("("); skipParenExpr();
          var bodyStartPos = pos;
          skipStmt();
          var endPos = pos;
          while (true) {
            tick();
            pos = condStart;
            expectOp("(");
            if (!phpBool(evalExpr(scope))) { break; }
            expectOp(")");
            var wr = runStmt(scope);
            if (wr) {
              if (wr.__signal === "break") { break; }
              if (wr.__signal === "return") { pos = endPos; return wr; }
            }
          }
          pos = endPos;
          return null;
        }
        if (matchId("for")) {
          expectOp("(");
          if (!matchOp(";")) { evalExpr(scope); expectOp(";"); }
          var cStart = pos;
          var hasCond = !(peek() && peek().val === ";");
          if (hasCond) { skipUntilOp(";"); }
          expectOp(";");
          var incStart = pos;
          var hasInc = !(peek() && peek().val === ")");
          if (hasInc) { skipUntilOp(")"); }
          expectOp(")");
          var fBodyStart = pos;
          skipStmt();
          var fEnd = pos;
          while (true) {
            tick();
            if (hasCond) {
              pos = cStart;
              if (!phpBool(evalExpr(scope))) { break; }
            }
            pos = fBodyStart;
            var fr = runStmt(scope);
            if (fr) {
              if (fr.__signal === "break") { break; }
              if (fr.__signal === "return") { pos = fEnd; return fr; }
            }
            if (hasInc) {
              pos = incStart;
              evalExpr(scope);
            }
          }
          pos = fEnd;
          return null;
        }
        if (matchId("foreach")) {
          expectOp("(");
          var arr = evalExpr(scope);
          if (!matchId("as")) { throw new Error("PHP Parse error: expected 'as' in foreach"); }
          var firstVar = next().val;
          var valVar = firstVar;
          var keyVar = null;
          if (matchOp("=>")) {
            keyVar = firstVar;
            valVar = next().val;
          }
          expectOp(")");
          var feBody = pos;
          skipStmt();
          var feEnd = pos;
          if (arr && arr.__phpArr) {
            for (var k = 0; k < arr.keys.length; k++) {
              tick();
              var sk = arr.keys[k];
              if (keyVar !== null) { scope[keyVar] = isNumericStr(sk) ? Number(sk) : sk; }
              scope[valVar] = arr.map[sk];
              pos = feBody;
              var fer = runStmt(scope);
              if (fer) {
                if (fer.__signal === "break") { break; }
                if (fer.__signal === "return") { pos = feEnd; return fer; }
              }
            }
          }
          pos = feEnd;
          return null;
        }
        evalExpr(scope);
        matchOp(";");
        return null;
      }

      function skipParenExpr() {
        var d = 1;
        while (pos < tokens.length && d > 0) {
          if (tokens[pos].type === "op" && tokens[pos].val === "(") { d++; }
          else if (tokens[pos].type === "op" && tokens[pos].val === ")") { d--; }
          pos++;
        }
      }

      function skipUntilOp(stopVal) {
        var d = 0;
        while (pos < tokens.length) {
          var t = tokens[pos];
          if (t.type === "op") {
            if (t.val === "(" || t.val === "[") { d++; }
            else if ((t.val === ")" || t.val === "]") && d > 0) { d--; }
            else if (d === 0 && t.val === stopVal) { break; }
          }
          pos++;
        }
      }

      function skipStmt() {
        var t = peek();
        if (!t) { return; }
        if (matchOp("{")) {
          var d = 1;
          while (pos < tokens.length && d > 0) {
            if (tokens[pos].type === "op" && tokens[pos].val === "{") { d++; }
            else if (tokens[pos].type === "op" && tokens[pos].val === "}") { d--; }
            pos++;
          }
          return;
        }
        if (matchId("if")) {
          expectOp("("); skipParenExpr(); skipStmt();
          while (matchId("elseif")) { expectOp("("); skipParenExpr(); skipStmt(); }
          if (matchId("else")) { skipStmt(); }
          return;
        }
        while (pos < tokens.length && !(tokens[pos].type === "op" && tokens[pos].val === ";")) { pos++; }
        matchOp(";");
      }

      function evalExpr(scope) { return parseAssign(scope); }

      function parseAssign(scope) {
        var t = peek();
        if (t && t.type === "var") {
          var save = pos;
          var vname = next().val;
          if (matchOp("=")) {
            var val = parseAssign(scope);
            scope[vname] = val;
            return val;
          }
          if (peek() && peek().type === "op" && (peek().val === "+=" || peek().val === "-=" || peek().val === "*=" || peek().val === "/=" || peek().val === ".=")) {
            var aop = next().val;
            var rhs = parseAssign(scope);
            var cur = scope[vname] === undefined ? 0 : scope[vname];
            if (aop === "+=") { scope[vname] = Number(cur) + Number(rhs); }
            else if (aop === "-=") { scope[vname] = Number(cur) - Number(rhs); }
            else if (aop === "*=") { scope[vname] = Number(cur) * Number(rhs); }
            else if (aop === "/=") { scope[vname] = Number(cur) / Number(rhs); }
            else if (aop === ".=") { scope[vname] = bounded(phpStr(cur) + phpStr(rhs)); }
            return scope[vname];
          }
          if (matchOp("[")) {
            var keyVal = matchOp("]") ? null : (function () { var kv = evalExpr(scope); expectOp("]"); return kv; })();
            if (matchOp("=")) {
              if (!scope[vname] || !scope[vname].__phpArr) { scope[vname] = makePhpArray(); }
              var av = parseAssign(scope);
              phpArrSet(scope[vname], keyVal, av);
              return av;
            }
          }
          pos = save;
        }
        return parseTernary(scope);
      }

      function parseTernary(scope) {
        var c = parseOr(scope);
        if (matchOp("?")) {
          var tVal = evalExpr(scope);
          expectOp(":");
          var fVal = parseTernary(scope);
          return phpBool(c) ? tVal : fVal;
        }
        return c;
      }

      function parseOr(scope) {
        var l = parseAnd(scope);
        while (matchOp("||") || matchId("or")) {
          var r = parseAnd(scope);
          l = phpBool(l) || phpBool(r);
        }
        return l;
      }

      function parseAnd(scope) {
        var l = parseEq(scope);
        while (matchOp("&&") || matchId("and")) {
          var r = parseEq(scope);
          l = phpBool(l) && phpBool(r);
        }
        return l;
      }

      function parseEq(scope) {
        var l = parseRel(scope);
        while (peek() && peek().type === "op" && (peek().val === "==" || peek().val === "===" || peek().val === "!=" || peek().val === "!==")) {
          var op = next().val;
          var r = parseRel(scope);
          if (op === "==") { l = (l == r); }
          else if (op === "===") { l = (l === r); }
          else if (op === "!=") { l = (l != r); }
          else { l = (l !== r); }
        }
        return l;
      }

      function parseRel(scope) {
        var l = parseAdd(scope);
        while (peek() && peek().type === "op" && (peek().val === "<" || peek().val === "<=" || peek().val === ">" || peek().val === ">=")) {
          var op = next().val;
          var r = parseAdd(scope);
          if (op === "<") { l = l < r; }
          else if (op === "<=") { l = l <= r; }
          else if (op === ">") { l = l > r; }
          else { l = l >= r; }
        }
        return l;
      }

      function parseAdd(scope) {
        var l = parseMul(scope);
        while (peek() && peek().type === "op" && (peek().val === "+" || peek().val === "-" || peek().val === ".")) {
          var op = next().val;
          var r = parseMul(scope);
          if (op === ".") { l = bounded(phpStr(l) + phpStr(r)); }
          else if (op === "+") { l = Number(l) + Number(r); }
          else { l = Number(l) - Number(r); }
        }
        return l;
      }

      function parseMul(scope) {
        var l = parseUnary(scope);
        while (peek() && peek().type === "op" && (peek().val === "*" || peek().val === "/" || peek().val === "%")) {
          var op = next().val;
          var r = parseUnary(scope);
          if (op === "*") { l = Number(l) * Number(r); }
          else if (op === "/") {
            if (Number(r) === 0) { throw new Error("PHP DivisionByZeroError"); }
            l = Number(l) / Number(r);
          } else {
            l = Number(l) % Number(r);
          }
        }
        return l;
      }

      function parseUnary(scope) {
        if (matchOp("!")) { return !phpBool(parseUnary(scope)); }
        if (matchOp("-")) { return -Number(parseUnary(scope)); }
        if (matchOp("++") && peek() && peek().type === "var") {
          var vn = next().val;
          scope[vn] = Number(scope[vn] || 0) + 1;
          return scope[vn];
        }
        if (matchOp("--") && peek() && peek().type === "var") {
          var vn2 = next().val;
          scope[vn2] = Number(scope[vn2] || 0) - 1;
          return scope[vn2];
        }
        return parsePrimary(scope);
      }

      function parsePrimary(scope) {
        var t = next();
        if (!t) { throw new Error("PHP Parse error: Unexpected end of expression"); }
        var val;
        if (t.type === "num" || t.type === "sstr") { val = t.val; }
        else if (t.type === "dstr") { val = interpolate(t.val, scope); }
        else if (t.type === "var") {
          if (matchOp("++")) {
            var old1 = Number(scope[t.val] || 0);
            scope[t.val] = old1 + 1;
            return old1;
          }
          if (matchOp("--")) {
            var old2 = Number(scope[t.val] || 0);
            scope[t.val] = old2 - 1;
            return old2;
          }
          val = Object.prototype.hasOwnProperty.call(scope, t.val) ? scope[t.val] : null;
        } else if (t.type === "op" && t.val === "(") {
          val = evalExpr(scope);
          expectOp(")");
        } else if (t.type === "op" && t.val === "[") {
          val = parseArrayLiteral(scope, "]");
        } else if (t.type === "id") {
          var low = t.val.toLowerCase();
          if (low === "true") { val = true; }
          else if (low === "false") { val = false; }
          else if (low === "null") { val = null; }
          else if (low === "array" && matchOp("(")) { val = parseArrayLiteral(scope, ")"); }
          else if (matchOp("(")) {
            var args = [];
            if (!matchOp(")")) {
              do { args.push(evalExpr(scope)); } while (matchOp(","));
              expectOp(")");
            }
            val = callPhpFunc(low, args, scope);
          } else {
            val = t.val;
          }
        } else {
          throw new Error("PHP Parse error: Unexpected token '" + t.val + "'");
        }
        while (matchOp("[")) {
          var k = evalExpr(scope);
          expectOp("]");
          if (val && val.__phpArr) { val = phpArrGet(val, k); }
          else if (typeof val === "string") { val = val.charAt(Number(k)); }
          else { val = null; }
        }
        return val;
      }

      function parseArrayLiteral(scope, closeSym) {
        var arr = makePhpArray();
        if (!matchOp(closeSym)) {
          do {
            if (peek() && peek().type === "op" && peek().val === closeSym) { break; }
            var first = evalExpr(scope);
            if (matchOp("=>")) {
              var second = evalExpr(scope);
              phpArrSet(arr, first, second);
            } else {
              phpArrSet(arr, null, first);
            }
          } while (matchOp(","));
          expectOp(closeSym);
        }
        return arr;
      }

      function callPhpFunc(name, args, scope) {
        if (name === "count" || name === "sizeof") { return args[0] && args[0].__phpArr ? args[0].keys.length : 0; }
        if (name === "strlen") { return phpStr(args[0]).length; }
        if (name === "strtoupper") { return phpStr(args[0]).toUpperCase(); }
        if (name === "strtolower") { return phpStr(args[0]).toLowerCase(); }
        if (name === "trim") { return phpStr(args[0]).trim(); }
        if (name === "str_replace") { return safeJoin(phpStr(args[2]).split(phpStr(args[0])), phpStr(args[1])); }
        if (name === "explode") {
          var parts = phpStr(args[1]).split(phpStr(args[0]));
          var resA = makePhpArray();
          for (var i = 0; i < parts.length; i++) { phpArrSet(resA, null, parts[i]); }
          return resA;
        }
        if (name === "implode" || name === "join") {
          var glue = phpStr(args[0]), arr = args[1];
          var items = [];
          for (var j = 0; j < arr.keys.length; j++) { items.push(phpStr(arr.map[arr.keys[j]])); }
          return safeJoin(items, glue);
        }
        if (name === "abs") { return Math.abs(Number(args[0])); }
        if (name === "round") { return Math.round(Number(args[0])); }
        if (name === "sqrt") { return Math.sqrt(Number(args[0])); }
        if (name === "pow") { return Math.pow(Number(args[0]), Number(args[1])); }
        if (name === "max") { return Math.max.apply(null, args.map(Number)); }
        if (name === "min") { return Math.min.apply(null, args.map(Number)); }
        if (name === "isset") { return args[0] !== null && args[0] !== undefined; }
        if (name === "empty") { return !phpBool(args[0]); }
        if (name === "is_array") { return Boolean(args[0] && args[0].__phpArr); }
        if (name === "number_format") { return Number(args[0]).toFixed(args[1] || 0); }
        if (name === "date") {
          var d = new Date();
          return phpStr(args[0])
            .replace("Y", d.getFullYear())
            .replace("m", ("0" + (d.getMonth() + 1)).slice(-2))
            .replace("d", ("0" + d.getDate()).slice(-2))
            .replace("H", ("0" + d.getHours()).slice(-2))
            .replace("i", ("0" + d.getMinutes()).slice(-2));
        }
        if (functions[name]) {
          var fn = functions[name];
          var local = {};
          for (var p = 0; p < fn.params.length; p++) {
            local[fn.params[p].name] = p < args.length ? args[p] : fn.params[p].def;
          }
          var savedTokens = tokens, savedPos = pos;
          tokens = fn.tokens;
          pos = 0;
          var r = runBlock(local);
          tokens = savedTokens;
          pos = savedPos;
          return r && r.__signal === "return" ? r.value : null;
        }
        throw new Error("PHP Fatal error: Call to undefined function " + name + "()");
      }

      return runBlock(globalVars);
    }

    var regex = /<\?(?:php)?([\s\S]*?)(?:\?>|$)/gi;
    var lastIdx = 0;
    var match;
    while ((match = regex.exec(code)) !== null) {
      out += code.slice(lastIdx, match.index);
      executePHPTokens(tokenizePHP(match[1]));
      lastIdx = regex.lastIndex;
    }
    out += code.slice(lastIdx);
    return out;
  }

  /* =========================================================
     3. PASCAL (FREE PASCAL / O/L & A/L ICT) INTERPRETER
     ========================================================= */
  function runPascal(code, inputs) {
    var inputList = inputs ? inputs.slice() : [];
    var inputIndex = 0;
    var output = makeOutput();
    var currentLine = "";
    var arrayCells = 0;
    var stepCount = 0;

    function tick() {
      stepCount++;
      if (stepCount > MAX_STEPS) {
        throw new Error("Runtime Error: Maximum step limit exceeded (possible infinite loop).");
      }
    }

    function tokenizePascal(src) {
      var tokens = [];
      var i = 0, len = src.length;
      while (i < len) {
        var ch = src.charAt(i);
        if (/\s/.test(ch)) { i++; continue; }
        if (ch === "{") {
          i++;
          while (i < len && src.charAt(i) !== "}") { i++; }
          i++; continue;
        }
        if (src.substr(i, 2) === "(*") {
          i += 2;
          while (i < len && src.substr(i, 2) !== "*)") { i++; }
          i += 2; continue;
        }
        if (src.substr(i, 2) === "//") {
          while (i < len && src.charAt(i) !== "\n") { i++; }
          continue;
        }
        if (ch === "'") {
          i++;
          var str = "";
          while (i < len) {
            if (src.charAt(i) === "'") {
              if (i + 1 < len && src.charAt(i + 1) === "'") { str += "'"; i += 2; continue; }
              i++; break;
            }
            str += src.charAt(i++);
          }
          tokens.push({ type: "str", val: str });
          continue;
        }
        if (/[0-9]/.test(ch)) {
          var nstr = "";
          var dot = false;
          while (i < len && (/[0-9]/.test(src.charAt(i)) || (src.charAt(i) === "." && !dot && src.charAt(i + 1) !== "." && /[0-9]/.test(src.charAt(i + 1))))) {
            if (src.charAt(i) === ".") { dot = true; }
            nstr += src.charAt(i++);
          }
          tokens.push({ type: "num", val: Number(nstr) });
          continue;
        }
        if (/[a-zA-Z_]/.test(ch)) {
          var id = "";
          while (i < len && /[a-zA-Z0-9_]/.test(src.charAt(i))) { id += src.charAt(i++); }
          tokens.push({ type: "id", val: id, low: id.toLowerCase() });
          continue;
        }
        var two = src.substr(i, 2);
        if (two === ":=" || two === "<>" || two === "<=" || two === ">=" || two === "..") {
          tokens.push({ type: "op", val: two }); i += 2; continue;
        }
        if ("+-*/=<>;:,.()[]".indexOf(ch) !== -1) {
          tokens.push({ type: "op", val: ch }); i++; continue;
        }
        throw new Error("Syntax Error: Unexpected character '" + ch + "'");
      }
      return tokens;
    }

    var tokens = tokenizePascal(code);
    var pos = 0;

    function peek() { return pos < tokens.length ? tokens[pos] : null; }
    function next() { return tokens[pos++]; }
    function isKw(w) { var t = peek(); return t && t.type === "id" && t.low === w; }
    function matchKw(w) { if (isKw(w)) { pos++; return true; } return false; }
    function isOp(v) { var t = peek(); return t && t.type === "op" && t.val === v; }
    function matchOp(v) { if (isOp(v)) { pos++; return true; } return false; }
    function expectOp(v) {
      if (!matchOp(v)) {
        var got = peek() ? (peek().val || peek().low) : "EOF";
        throw new Error("Syntax Error: Expected '" + v + "', found '" + got + "'");
      }
    }
    function expectKw(w) {
      if (!matchKw(w)) {
        var got = peek() ? (peek().val || peek().low) : "EOF";
        throw new Error("Syntax Error: Expected '" + w + "', found '" + got + "'");
      }
    }

    var globalScope = { __parent: null, __vars: {}, __types: {} };
    var routines = {};

    function defaultForType(typeName) {
      var t = typeName.toLowerCase();
      if (t === "integer" || t === "real") { return 0; }
      if (t === "string" || t === "char") { return ""; }
      if (t === "boolean") { return false; }
      return 0;
    }

    function lookupVar(scope, lowName) {
      var c = scope;
      while (c) {
        if (Object.prototype.hasOwnProperty.call(c.__vars, lowName)) { return c.__vars[lowName]; }
        c = c.__parent;
      }
      return undefined;
    }

    function setVar(scope, lowName, val) {
      var c = scope;
      while (c) {
        if (Object.prototype.hasOwnProperty.call(c.__vars, lowName)) { c.__vars[lowName] = val; return; }
        c = c.__parent;
      }
      scope.__vars[lowName] = val;
    }

    function parseDeclarations(scope) {
      while (isKw("const") || isKw("var") || isKw("procedure") || isKw("function")) {
        if (matchKw("const")) {
          while (peek() && peek().type === "id" && !isKw("var") && !isKw("procedure") && !isKw("function") && !isKw("begin")) {
            var cname = next().low;
            expectOp("=");
            scope.__vars[cname] = evalExpr(scope);
            expectOp(";");
          }
        } else if (matchKw("var")) {
          while (peek() && peek().type === "id" && !isKw("const") && !isKw("var") && !isKw("procedure") && !isKw("function") && !isKw("begin")) {
            var names = [];
            do { names.push(next().low); } while (matchOp(","));
            expectOp(":");
            if (matchKw("array")) {
              expectOp("[");
              var lo = evalExpr(scope);
              expectOp("..");
              var hi = evalExpr(scope);
              expectOp("]");
              expectKw("of");
              var elemType = next().low;
              expectOp(";");
              if (typeof lo !== "number" || typeof hi !== "number" || lo !== Math.floor(lo) ||
                  hi !== Math.floor(hi) || Math.abs(lo) > 9007199254740991 ||
                  Math.abs(hi) > 9007199254740991 || hi < lo) throw new Error("Invalid array bounds");
              arrayCells += (hi - lo + 1) * names.length;
              checkSize(arrayCells, MAX_ITEMS);
              for (var n = 0; n < names.length; n++) {
                var arrObj = { __pasArr: true, lo: lo, hi: hi, data: {} };
                for (var idx = lo; idx <= hi; idx++) { arrObj.data[idx] = defaultForType(elemType); }
                scope.__vars[names[n]] = arrObj;
                scope.__types[names[n]] = elemType;
              }
            } else {
              var tname = next().low;
              expectOp(";");
              for (var n2 = 0; n2 < names.length; n2++) {
                scope.__vars[names[n2]] = defaultForType(tname);
                scope.__types[names[n2]] = tname;
              }
            }
          }
        } else if (matchKw("procedure") || matchKw("function")) {
          var isFunc = tokens[pos - 1].low === "function";
          var rName = next().low;
          var params = [];
          if (matchOp("(")) {
            if (!matchOp(")")) {
              do {
                matchKw("var");
                var pNames = [];
                do { pNames.push(next().low); } while (matchOp(","));
                expectOp(":");
                var pType = next().low;
                for (var pi = 0; pi < pNames.length; pi++) { params.push({ name: pNames[pi], type: pType }); }
              } while (matchOp(";"));
              expectOp(")");
            }
          }
          var retType = "integer";
          if (isFunc) {
            expectOp(":");
            retType = next().low;
          }
          expectOp(";");
          var routineScopeTemplate = { vars: [], isFunc: isFunc, retType: retType, params: params };
          if (matchKw("var")) {
            while (peek() && peek().type === "id" && !isKw("begin")) {
              var lNames = [];
              do { lNames.push(next().low); } while (matchOp(","));
              expectOp(":");
              var lType = next().low;
              expectOp(";");
              for (var li = 0; li < lNames.length; li++) { routineScopeTemplate.vars.push({ name: lNames[li], type: lType }); }
            }
          }
          var bodyStart = pos;
          skipCompound();
          var bodyEnd = pos;
          expectOp(";");
          routineScopeTemplate.bodyStart = bodyStart;
          routineScopeTemplate.bodyEnd = bodyEnd;
          routines[rName] = routineScopeTemplate;
        }
      }
    }

    function skipCompound() {
      expectKw("begin");
      var d = 1;
      while (pos < tokens.length && d > 0) {
        if (isKw("begin") || isKw("case")) { d++; }
        else if (isKw("end")) { d--; }
        pos++;
      }
    }

    function skipStatement() {
      if (isKw("begin")) { skipCompound(); return; }
      if (isKw("if")) {
        next();
        while (!isKw("then") && pos < tokens.length) { pos++; }
        matchKw("then");
        skipStatement();
        if (matchKw("else")) { skipStatement(); }
        return;
      }
      if (isKw("for") || isKw("while")) {
        while (!isKw("do") && pos < tokens.length) { pos++; }
        matchKw("do");
        skipStatement();
        return;
      }
      if (isKw("repeat")) {
        next();
        while (!isKw("until") && pos < tokens.length) { pos++; }
        matchKw("until");
        while (!isOp(";") && !isKw("end") && !isKw("else") && pos < tokens.length) { pos++; }
        return;
      }
      while (pos < tokens.length && !isOp(";") && !isKw("end") && !isKw("else") && !isKw("until")) {
        if (matchOp("(")) {
          var pd = 1;
          while (pos < tokens.length && pd > 0) {
            if (isOp("(")) { pd++; } else if (isOp(")")) { pd--; }
            pos++;
          }
        } else {
          pos++;
        }
      }
    }

    function execCompound(scope) {
      expectKw("begin");
      while (peek() && !isKw("end")) {
        var sig = execStmt(scope);
        if (sig) {
          while (peek() && !isKw("end")) { pos++; }
          expectKw("end");
          return sig;
        }
        matchOp(";");
      }
      expectKw("end");
      return null;
    }

    function execStmt(scope) {
      tick();
      if (!peek() || isKw("end") || isKw("else") || isKw("until") || isOp(";")) { return null; }
      if (isKw("begin")) { return execCompound(scope); }
      if (matchKw("break")) { return { __signal: "break" }; }
      if (matchKw("continue")) { return { __signal: "continue" }; }
      if (matchKw("exit")) { return { __signal: "exit" }; }

      if (matchKw("writeln") || matchKw("write")) {
        var isLn = tokens[pos - 1].low === "writeln";
        if (matchOp("(")) {
          if (!matchOp(")")) {
            do {
              var v = evalExpr(scope);
              var decimals = null;
              if (matchOp(":")) {
                evalExpr(scope); // width
                if (matchOp(":")) { decimals = evalExpr(scope); }
              }
              if (decimals !== null && typeof v === "number") { v = v.toFixed(decimals); }
              else if (typeof v === "boolean") { v = v ? "TRUE" : "FALSE"; }
              currentLine = bounded(currentLine + String(v));
            } while (matchOp(","));
            expectOp(")");
          }
        }
        if (isLn) {
          output.push(currentLine);
          currentLine = "";
        }
        return null;
      }

      if (matchKw("readln") || matchKw("read")) {
        if (matchOp("(")) {
          if (!matchOp(")")) {
            do {
              var vTok = next();
              var promptHint = currentLine || (output.length ? output[output.length - 1] : "") || ("Enter " + vTok.val + ":");
              if (inputIndex < inputList.length) {
                var raw = inputList[inputIndex++];
                output.push(currentLine + raw);
                currentLine = "";
                var ttype = (scope.__types[vTok.low] || globalScope.__types[vTok.low] || "string").toLowerCase();
                var parsed = raw;
                if (ttype === "integer") { parsed = parseInt(raw, 10) || 0; }
                else if (ttype === "real") { parsed = parseFloat(raw) || 0; }
                setVar(scope, vTok.low, parsed);
              } else {
                throw makeInputInterrupt(promptHint);
              }
            } while (matchOp(","));
            expectOp(")");
          }
        }
        return null;
      }

      if (matchKw("if")) {
        var cond = evalExpr(scope);
        expectKw("then");
        var res = null;
        if (cond) {
          res = execStmt(scope);
          if (matchKw("else")) { skipStatement(); }
        } else {
          skipStatement();
          if (matchKw("else")) { res = execStmt(scope); }
        }
        return res;
      }

      if (matchKw("for")) {
        var loopVar = next().low;
        expectOp(":=");
        var startVal = evalExpr(scope);
        var isDown = matchKw("downto");
        if (!isDown) { expectKw("to"); }
        var endVal = evalExpr(scope);
        expectKw("do");
        var fBodyPos = pos;
        skipStatement();
        var fEndPos = pos;
        for (var i = startVal; isDown ? (i >= endVal) : (i <= endVal); i += (isDown ? -1 : 1)) {
          tick();
          setVar(scope, loopVar, i);
          pos = fBodyPos;
          var fr = execStmt(scope);
          if (fr) {
            if (fr.__signal === "break") { break; }
            if (fr.__signal === "exit") { pos = fEndPos; return fr; }
          }
        }
        pos = fEndPos;
        return null;
      }

      if (matchKw("while")) {
        var wCondPos = pos;
        while (!isKw("do") && pos < tokens.length) { pos++; }
        expectKw("do");
        var wBodyPos = pos;
        skipStatement();
        var wEndPos = pos;
        while (true) {
          tick();
          pos = wCondPos;
          if (!evalExpr(scope)) { break; }
          expectKw("do");
          var wr = execStmt(scope);
          if (wr) {
            if (wr.__signal === "break") { break; }
            if (wr.__signal === "exit") { pos = wEndPos; return wr; }
          }
        }
        pos = wEndPos;
        return null;
      }

      if (matchKw("repeat")) {
        var rStart = pos;
        var rEnd = pos;
        while (true) {
          tick();
          pos = rStart;
          while (peek() && !isKw("until")) {
            var rr = execStmt(scope);
            if (rr && rr.__signal === "break") {
              while (peek() && !isKw("until")) { pos++; }
              expectKw("until");
              evalExpr(scope);
              return null;
            }
            matchOp(";");
          }
          expectKw("until");
          var stop = evalExpr(scope);
          rEnd = pos;
          if (stop) { break; }
        }
        pos = rEnd;
        return null;
      }

      var idTok = next();
      if (!idTok || idTok.type !== "id") {
        throw new Error("Syntax Error: Unexpected token");
      }
      if (matchOp("[")) {
        var arrIdx = evalExpr(scope);
        expectOp("]");
        expectOp(":=");
        var arrObj = lookupVar(scope, idTok.low);
        arrObj.data[arrIdx] = evalExpr(scope);
        return null;
      }
      if (matchOp(":=")) {
        setVar(scope, idTok.low, evalExpr(scope));
        return null;
      }
      var args = [];
      if (matchOp("(")) {
        if (!matchOp(")")) {
          do { args.push(evalExpr(scope)); } while (matchOp(","));
          expectOp(")");
        }
      }
      callRoutine(idTok.low, args, scope);
      return null;
    }

    function callRoutine(lowName, args, callerScope) {
      if (lowName === "inc") {
        // Note: simplified value helper if needed
        return null;
      }
      if (lowName === "length") { return String(args[0]).length; }
      if (lowName === "upcase" || lowName === "uppercase") { return String(args[0]).toUpperCase(); }
      if (lowName === "lowercase") { return String(args[0]).toLowerCase(); }
      if (lowName === "abs") { return Math.abs(args[0]); }
      if (lowName === "sqr") { return args[0] * args[0]; }
      if (lowName === "sqrt") { return Math.sqrt(args[0]); }
      if (lowName === "round") { return Math.round(args[0]); }
      if (lowName === "trunc") { return Math.trunc ? Math.trunc(args[0]) : (args[0] < 0 ? Math.ceil(args[0]) : Math.floor(args[0])); }
      if (lowName === "odd") { return Math.abs(args[0]) % 2 === 1; }
      if (lowName === "chr") { return String.fromCharCode(args[0]); }
      if (lowName === "ord") { return String(args[0]).charCodeAt(0); }
      if (lowName === "random") { return args.length ? Math.floor(Math.random() * args[0]) : Math.random(); }

      var r = routines[lowName];
      if (!r) { throw new Error("Runtime Error: Unknown identifier '" + lowName + "'"); }
      var localScope = { __parent: globalScope, __vars: {}, __types: {} };
      for (var i = 0; i < r.params.length; i++) {
        localScope.__vars[r.params[i].name] = args[i];
        localScope.__types[r.params[i].name] = r.params[i].type;
      }
      for (var j = 0; j < r.vars.length; j++) {
        localScope.__vars[r.vars[j].name] = defaultForType(r.vars[j].type);
        localScope.__types[r.vars[j].name] = r.vars[j].type;
      }
      if (r.isFunc) {
        localScope.__vars[lowName] = defaultForType(r.retType);
      }
      var savedPos = pos;
      pos = r.bodyStart;
      execCompound(localScope);
      pos = savedPos;
      return r.isFunc ? localScope.__vars[lowName] : null;
    }

    function evalExpr(scope) { return parseRel(scope); }

    function parseRel(scope) {
      var l = parseAdd(scope);
      if (peek() && peek().type === "op" && (peek().val === "=" || peek().val === "<>" || peek().val === "<" || peek().val === "<=" || peek().val === ">" || peek().val === ">=")) {
        var op = next().val;
        var r = parseAdd(scope);
        if (op === "=") { return l === r; }
        if (op === "<>") { return l !== r; }
        if (op === "<") { return l < r; }
        if (op === "<=") { return l <= r; }
        if (op === ">") { return l > r; }
        return l >= r;
      }
      return l;
    }

    function parseAdd(scope) {
      var l = parseMul(scope);
      while (isOp("+") || isOp("-") || isKw("or")) {
        var t = next();
        var r = parseMul(scope);
        if (t.val === "+") { l = bounded(l + r); }
        else if (t.val === "-") { l = l - r; }
        else { l = Boolean(l || r); }
      }
      return l;
    }

    function parseMul(scope) {
      var l = parseUnary(scope);
      while (isOp("*") || isOp("/") || isKw("div") || isKw("mod") || isKw("and")) {
        var t = next();
        var r = parseUnary(scope);
        if (t.val === "*") { l = l * r; }
        else if (t.val === "/") {
          if (r === 0) { throw new Error("Runtime Error: Division by zero"); }
          l = l / r;
        } else if (t.low === "div") {
          if (r === 0) { throw new Error("Runtime Error: Division by zero"); }
          l = Math.floor(l / r);
        } else if (t.low === "mod") {
          l = l % r;
        } else {
          l = Boolean(l && r);
        }
      }
      return l;
    }

    function parseUnary(scope) {
      if (matchOp("-")) { return -parseUnary(scope); }
      if (matchOp("+")) { return +parseUnary(scope); }
      if (matchKw("not")) { return !parseUnary(scope); }
      return parsePrimary(scope);
    }

    function parsePrimary(scope) {
      var t = next();
      if (!t) { throw new Error("Syntax Error: Unexpected end of expression"); }
      if (t.type === "num" || t.type === "str") { return t.val; }
      if (t.type === "op" && t.val === "(") {
        var v = evalExpr(scope);
        expectOp(")");
        return v;
      }
      if (t.type === "id") {
        if (t.low === "true") { return true; }
        if (t.low === "false") { return false; }
        if (matchOp("(")) {
          var args = [];
          if (!matchOp(")")) {
            do { args.push(evalExpr(scope)); } while (matchOp(","));
            expectOp(")");
          }
          return callRoutine(t.low, args, scope);
        }
        if (matchOp("[")) {
          var idx = evalExpr(scope);
          expectOp("]");
          var arr = lookupVar(scope, t.low);
          return arr && arr.__pasArr ? arr.data[idx] : undefined;
        }
        var vFound = lookupVar(scope, t.low);
        if (vFound === undefined) {
          if (routines[t.low]) { return callRoutine(t.low, [], scope); }
          throw new Error("Runtime Error: Undeclared identifier '" + t.val + "'");
        }
        return vFound;
      }
      throw new Error("Syntax Error: Unexpected token '" + (t.val || t.low) + "'");
    }

    if (matchKw("program")) {
      next();
      expectOp(";");
    }
    parseDeclarations(globalScope);
    execCompound(globalScope);
    expectOp(".");
    if (currentLine !== "") { output.push(currentLine); }
    return output.join("\n");
  }

  var api = {
    runPython: runPython,
    runPHP: runPHP,
    runPascal: runPascal,
    formatError: formatError
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NDEngines = api;
  }
})(typeof self !== "undefined" ? self : global);
