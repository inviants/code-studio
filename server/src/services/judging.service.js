
export function outputsMatch(actual, expected) {
  const tokens = (value) =>
    String(value ?? "").trim().split(/\s+/).filter(Boolean);

  const tokenEqual = (a, b) => {
    if (a === b) return true;

    const x = Number(a);
    const y = Number(b);

    if (Number.isFinite(x) && Number.isFinite(y)) {
      return (
        Math.abs(x - y) <=
        1e-6 * Math.max(1, Math.abs(x), Math.abs(y))
      );
    }

    const la = a.toLowerCase();
    const lb = b.toLowerCase();

    return (
      (la === "true" || la === "false") &&
      la === lb
    );
  };

  const a = tokens(actual);
  const e = tokens(expected);

  return (
    a.length === e.length &&
    a.every((token, index) => tokenEqual(token, e[index]))
  );
}

export function verdictFromStatus(statusId, error = "") {
  if (statusId === 5) return "Time Limit Exceeded";
  if (statusId === 6) return "Compilation Error";

  const errorText = String(error).toLowerCase();

  const compilationPatterns = [
    "syntaxerror",
    "syntax error",
    "compilation error",
    "compile error",
    "compiler error",
    "compilation failed",
    "expected ':'",
    "expected ';'",
    "cannot find symbol",
    "error: expected",
  ];

  if (compilationPatterns.some((pattern) =>
    errorText.includes(pattern)
  )) {
    return "Compilation Error";
  }

  if (statusId > 3) return "Runtime Error";

  return null;
}

export async function judgeTests(tests, run) {
  const results = await Promise.all(
    tests.map(async (test) => ({
      test,
      result: await run(test),
    }))
  );

  let passed = 0;
  let failure = null;
  let time = 0;
  let memory = 0;
  let simulated = false;

  results.forEach(({ test, result }, index) => {
    time = Math.max(time, Number(result.time) || 0);
    memory = Math.max(memory, Number(result.memory) || 0);
    simulated = simulated || !!result.simulated;

    const failedVerdict = verdictFromStatus(
      result.statusId,
      result.error
    );

    if (
      !failedVerdict &&
      outputsMatch(result.output, test.output)
    ) {
      passed++;
      return;
    }

    if (failure) return;

    failure = {
      index: index + 1,
      hidden: test.hidden,
      verdict: failedVerdict || "Wrong Answer",
      error: result.error || undefined,
      ...(test.hidden
        ? {}
        : {
            input: test.input,
            expected: test.output,
            actual: result.output,
          }),
    };
  });

  return {
    verdict: failure ? failure.verdict : "Accepted",
    accepted: !failure,
    passed,
    total: results.length,
    failure,
    time,
    memory,
    simulated,
  };
}
