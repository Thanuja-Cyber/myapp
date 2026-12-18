var assert = require("assert");
var engines = require("../app/src/main/assets/www/js/engines.js");

function testPython() {
  var r1 = engines.runPython('name = "ND ICT HUB"\nyear = 2026\nprint("Welcome to", name)\nprint("Practical Python", year)');
  assert.strictEqual(r1, "Welcome to ND ICT HUB\nPractical Python 2026");

  var r2 = engines.runPython('total = 0\nfor i in range(1, 6):\n    total = total + i\nprint("Final Sum =", total)');
  assert.strictEqual(r2, "Final Sum = 15");

  var r3 = engines.runPython('def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\nprint(fact(5))');
  assert.strictEqual(r3, "120");

  var r4 = engines.runPython('def square(n):\n    return n * n\nnum = int(input("Enter:"))\nprint("Sq:", square(num))', ["7"]);
  assert.strictEqual(r4, "Enter: 7\nSq: 49");

  var needInputCaught = false;
  try {
    engines.runPython('x = input("Name:")\nprint(x)', []);
  } catch (e) {
    needInputCaught = Boolean(e && e.__needInput && e.prompt === "Name:");
  }
  assert.strictEqual(needInputCaught, true);
  console.log("Python tests passed!");
}

function testPHP() {
  var p1 = engines.runPHP('<?php\n$hub = "ND ICT HUB";\n$students = 120;\necho "Welcome to $hub!\\n";\necho "Active learners: " . $students . "\\n";\n?>');
  assert.strictEqual(p1, "Welcome to ND ICT HUB!\nActive learners: 120\n");

  var p2 = engines.runPHP('<?php\n$langs = ["Python", "HTML", "CSS", "PHP", "Pascal"];\necho count($langs) . "\\n";\nforeach ($langs as $i => $item) {\n    echo ($i + 1) . ". " . $item . "\\n";\n}\n?>');
  assert.strictEqual(p2, "5\n1. Python\n2. HTML\n3. CSS\n4. PHP\n5. Pascal\n");

  var p3 = engines.runPHP('<?php\nfunction checkPass($mark) {\n    if ($mark >= 50) { return "PASS"; } else { return "TRY AGAIN"; }\n}\necho checkPass(85) . "-" . checkPass(42);\n?>');
  assert.strictEqual(p3, "PASS-TRY AGAIN");
  console.log("PHP tests passed!");
}

function testPascal() {
  var s1 = engines.runPascal("program HelloND;\nbegin\n  writeln('Welcome to ND ICT HUB');\n  writeln('Pascal Practical Lab');\nend.");
  assert.strictEqual(s1, "Welcome to ND ICT HUB\nPascal Practical Lab");

  var s2 = engines.runPascal("program SumNumbers;\nvar\n  i, total : integer;\nbegin\n  total := 0;\n  for i := 1 to 5 do\n    total := total + i;\n  writeln('Final Sum = ', total);\nend.");
  assert.strictEqual(s2, "Final Sum = 15");

  var s3 = engines.runPascal("program GradeChecker;\nvar\n  marks : integer;\nbegin\n  writeln('Enter marks:');\n  readln(marks);\n  if marks >= 75 then\n    writeln('Grade: A')\n  else\n    writeln('Grade: B');\nend.", ["82"]);
  assert.strictEqual(s3, "Enter marks:\n82\nGrade: A");

  var s4 = engines.runPascal("program AreaCalc;\nvar\n  w, h : integer;\nprocedure ShowArea(a, b : integer);\nbegin\n  writeln('Area = ', a * b);\nend;\nbegin\n  w := 8;\n  h := 5;\n  ShowArea(w, h);\nend.");
  assert.strictEqual(s4, "Area = 40");

  var s5 = engines.runPascal("program FuncTest;\nfunction DoubleVal(x : integer) : integer;\nbegin\n  DoubleVal := x * 2;\nend;\nbegin\n  writeln(DoubleVal(9));\nend.");
  assert.strictEqual(s5, "18");

  console.log("Pascal tests passed!");
}

testPython();
testPHP();
testPascal();
console.log("Core interpreter checks passed.");

assert.strictEqual(engines.runPython('print(range(5, 0, -2))'), '[5, 3, 1]');
assert.throws(() => engines.runPython('print(len(range(900000000)))'), /Workspace limit/);
assert.throws(() => engines.runPython('print("x" * 100000000)'), /Workspace limit/);
assert.throws(() => engines.runPython('while True:\n    print(123456789012345)'), /Workspace limit|step limit/);
assert.throws(() => engines.runPHP('<?php $x="a"; for ($i=0; $i<25; $i++) { $x .= $x; } echo $x; ?>'), /Workspace limit/);
assert.throws(() => engines.runPascal('program X; var n : array[1..900000000] of integer; begin writeln(1); end.'), /Workspace limit/);
console.log("Bounded execution checks passed.");
