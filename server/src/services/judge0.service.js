
const LANGUAGE_IDS = {
  javascript: 102,
  python: 113,
  java: 91,
  cpp: 105,
};

const LANGUAGE_ALIASES = {
  js: "javascript",
  "c++": "cpp",
};

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function readJsonResponse(response, action) {
  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `OnlineCompiler returned a non-JSON response during ${action}. HTTP ${response.status}: ${text.slice(0, 250)}`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `OnlineCompiler request failed with HTTP ${response.status}.`
    );
  }

  return data;
}

function isCompilationError(result) {
  const compileOutput = String(result.compile_output || "").trim();
  const errorText = String(result.stderr || "").toLowerCase();

  if (compileOutput) return true;

  const patterns = [
    "syntaxerror",
    "syntax error",
    "indentationerror",
    "taberror",
    "compilation error",
    "compilation failed",
    "cannot find symbol",
    "error: expected",
    "expected ':'",
    "expected ';'",
    "expected identifier",
    "unexpected token",
  ];

  return patterns.some((pattern) =>
    errorText.includes(pattern)
  );
}

export async function runCode({ code, language, input = "" }) {
  const normalized = String(language).trim().toLowerCase();
  const selected = LANGUAGE_ALIASES[normalized] || normalized;
  const languageId = LANGUAGE_IDS[selected];

  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  if (!code?.trim()) {
    throw new Error("Please write some code first.");
  }

  const baseUrl = (
    process.env.JUDGE0_URL ||
    "https://api.onlinecompiler.io/api/judge0"
  ).trim().replace(/\/+$/, "");

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  if (process.env.JUDGE0_AUTH_TOKEN) {
    headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN;
  }

  const created = await fetch(
    `${baseUrl}/submissions?base64_encoded=false&wait=false`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        stdin: input,
        cpu_time_limit: 5,
        wall_time_limit: 10,
        memory_limit: 128000,
      }),
      signal: AbortSignal.timeout(15000),
    }
  );

  const submission = await readJsonResponse(
    created,
    "creating submission"
  );

  if (!submission.token) {
    throw new Error("OnlineCompiler did not return a submission token.");
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    await sleep(1000);

    const response = await fetch(
      `${baseUrl}/submissions/${submission.token}?base64_encoded=false`,
      {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(15000),
      }
    );

    const result = await readJsonResponse(
      response,
      "fetching execution result"
    );

    const originalStatusId = result.status?.id;

    if (originalStatusId === 1 || originalStatusId === 2) {
      continue;
    }

    if (typeof originalStatusId !== "number") {
      throw new Error(
        "Invalid execution status returned by OnlineCompiler."
      );
    }

    const compilationError = isCompilationError(result);

    return {
      output: result.stdout || "",
      error:
        result.compile_output ||
        result.stderr ||
        result.message ||
        "",
      status: compilationError
        ? "Compilation Error"
        : result.status?.description || "Unknown",
      statusId: compilationError ? 6 : originalStatusId,
      time: result.time,
      memory: result.memory,
    };
  }

  throw new Error(
    "Execution timed out while waiting for OnlineCompiler."
  );
}
