/* Dedicated local worker. Loading and interpreting student code stays off the UI thread. */
importScripts("engines.js");
self.onmessage = function (event) {
  var job = event.data;
  var start = Date.now();
  var engines = self.NDEngines;
  try {
    var result;
    if (job.lab === "python") result = engines.runPython(job.code, job.inputs);
    else if (job.lab === "php") result = engines.runPHP(job.code);
    else if (job.lab === "pascal") result = engines.runPascal(job.code, job.inputs);
    else throw new Error("Unknown coding lab");
    self.postMessage({ text: result, elapsed: Date.now() - start });
  } catch (e) {
    if (e && e.__needInput) self.postMessage({ prompt: e.prompt });
    else self.postMessage({ error: engines.formatError(e, "Execution Error") });
  }
};
