
import { apiRequest } from "../../lib/api";

export async function judgeSample({ code, language, problem }) {
  if (!problem?.id) {
    throw new Error("Problem ID is missing.");
  }

  const data = await apiRequest("/api/run/sample", {
    method: "POST",
    body: JSON.stringify({
      problem_id: problem.id,
      language,
      code,
    }),
  });

  return {
    ...data,
    mode: "run",
  };
}

export async function submitSolution({ problemId, language, code }) {
  const data = await apiRequest("/api/submissions", {
    method: "POST",
    body: JSON.stringify({
      problem_id: problemId,
      language,
      code,
    }),
  });

  if (!data?.success) {
    throw new Error(data?.error || data?.message || "Submission failed.");
  }

  return {
    ...data,
    mode: "submit",
  };
}

export function formatJudgement(j) {
  if (j.verdict === "Not Judged") return j.message;

  const lines = [];

  if (j.mode === "run") {
    lines.push(
      j.accepted
        ? "✔ Sample test passed."
        : `✘ ${j.verdict} on the sample test.`
    );
  } else {
    lines.push(
      j.accepted
        ? `✔ Accepted — all ${j.total} test case${j.total === 1 ? "" : "s"} passed.`
        : `✘ ${j.verdict} — passed ${j.passed} of ${j.total} test cases.`
    );
  }

  const f = j.failure;

  if (f) {
    lines.push("");
    lines.push(
      f.hidden
        ? `Failed on hidden test #${f.index}.`
        : "Failed on the sample test."
    );

    if (f.error) {
      lines.push("", f.error.trim());
    }

    if (!f.hidden) {
      lines.push(
        "",
        "Input:",
        (f.input || "").trim() || "(empty)",
        "",
        "Expected output:",
        (f.expected || "").trim(),
        "",
        "Your output:",
        (f.actual || "").trim() || "(no output)"
      );
    } else if (f.verdict === "Wrong Answer") {
      lines.push("The input and expected output of hidden tests are not shown.");
    }
  }

  lines.push("");

  if (j.simulated) {
    lines.push("⚠ Code runner unreachable — this verdict is SIMULATED (demo mode).");
  }

  if (j.sampleOnly && j.accepted) {
    lines.push("Note: only the sample test is configured for this problem, so the check is limited.");
  }

  if (j.time) lines.push(`Time: ${j.time}s`);
  if (j.memory) lines.push(`Memory: ${j.memory} KB`);

  return lines.join("\n").trim();
}
