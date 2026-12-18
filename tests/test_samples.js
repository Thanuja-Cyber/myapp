// Confirm the bundled snippets still run in the same engines used by the worker.
const assert = require("assert");
const engines = require("../app/src/main/assets/www/js/engines.js");
global.window = {};
require("../app/src/main/assets/www/js/i18n.js");
const samples = window.ND_LAB_SAMPLES;
const cases = {
  python: [engines.runPython, ["Practical Python 2026", "Final Sum = 15", "Grade: A", "Square of 7 is 49"]],
  php: [engines.runPHP, ["Active learners: 120", "Pascal", "PASS"]],
  pascal: [engines.runPascal, ["Pascal Practical Lab", "Final Sum = 15", "Grade: A", "40"]]
};
for (const [key, [run, checks]] of Object.entries(cases)) {
  assert.strictEqual(samples[key].length, checks.length);
  samples[key].forEach((sample, i) => {
    const result = run(sample.code, [key === "python" ? "7" : "82"]);
    assert(result.includes(checks[i]), sample.label + " produced " + result);
    console.log(key, sample.label, "passed");
  });
}
