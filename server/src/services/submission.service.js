
import { query } from "../config/database.js";
import { runCode } from "./judge0.service.js";
import { judgeTests } from "./judging.service.js";

const LANGUAGES = ["javascript", "python", "java", "cpp"];

const LIMITS = {
  maxCodeChars: 64000,
  maxProblemIdChars: 200,
  submissionsPerMinute: 10,
};

const throwError = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};

export async function submitSolution(userId, input) {
  const body = input ?? {};

  const problemId =
    typeof body.problem_id === "string"
      ? body.problem_id.trim()
      : "";

  const language =
    typeof body.language === "string"
      ? body.language.trim().toLowerCase()
      : "";

  const code =
    typeof body.code === "string"
      ? body.code
      : "";

  const contestId =
    typeof body.contest_id === "string" && body.contest_id.trim()
      ? body.contest_id.trim()
      : null;

  if (!problemId || problemId.length > LIMITS.maxProblemIdChars) {
    throwError("Invalid problem.");
  }

  if (!LANGUAGES.includes(language)) {
    throwError("Unsupported language.");
  }

  if (!code.trim()) {
    throwError("Please write some code first.");
  }

  if (code.length > LIMITS.maxCodeChars) {
    throwError("Code is too long.", 413);
  }

  // Capture the attempt time before code execution.
  const submittedAt = new Date();

  // Rate limit submissions.
  const recent = await query(
    `SELECT COUNT(*)::int AS count
     FROM submissions
     WHERE user_id = $1
       AND submitted_at >= NOW() - INTERVAL '1 minute'`,
    [userId]
  );

  if (recent.rows[0].count >= LIMITS.submissionsPerMinute) {
    throwError(
      "You are submitting too fast. Please wait a minute and try again.",
      429
    );
  }

  // Validate contest participation and timing when this is a contest submission.
  let contestStartTime = null;

  if (contestId) {
    const contestResult = await query(
      `SELECT
         c.id,
         c.start_time,
         c.end_time
       FROM contests c
       JOIN contest_registrations cr
         ON cr.contest_id = c.id
       JOIN contest_problems cp
         ON cp.contest_id = c.id
       WHERE c.id = $1
         AND cr.user_id = $2
         AND cp.problem_id = $3
       LIMIT 1`,
      [contestId, userId, problemId]
    );

    if (!contestResult.rows.length) {
      throwError(
        "You are not registered for this contest, or this problem does not belong to it.",
        403
      );
    }

    const contest = contestResult.rows[0];

    if (submittedAt < new Date(contest.start_time)) {
      throwError("This contest has not started yet.");
    }

    if (submittedAt > new Date(contest.end_time)) {
      throwError("This contest has ended.");
    }

    contestStartTime = contest.start_time;
  }

  // Validate published problem.
  const problemResult = await query(
    `SELECT id
     FROM problems
     WHERE id = $1
       AND is_published = TRUE`,
    [problemId]
  );

  if (problemResult.rows.length === 0) {
    throwError("Problem not found.", 404);
  }

  // Fetch test cases.
  const testsResult = await query(
    `SELECT input, output, is_sample
     FROM problem_tests
     WHERE problem_id = $1
     ORDER BY position ASC`,
    [problemId]
  );

  const tests = testsResult.rows.map((test) => ({
    input: test.input,
    output: test.output,
    hidden: !test.is_sample,
  }));

  if (tests.length === 0) {
    return {
      success: true,
      verdict: "Not Judged",
      accepted: false,
      message:
        "This problem has no tests configured, so it cannot be verified. Ask the admin to add test cases.",
    };
  }

  // Execute and judge code.
  const judgement = await judgeTests(tests, (test) =>
    runCode({
      code,
      language,
      input: test.input,
    })
  );

  // Save every attempt, including contest ID when applicable.
  const saved = await query(
    `INSERT INTO submissions (
       user_id,
       problem_id,
       contest_id,
       language,
       code,
       status,
       passed,
       total,
       execution_time,
       memory_used,
       submitted_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING
       id,
       user_id,
       problem_id,
       contest_id,
       language,
       status,
       passed,
       total,
       execution_time,
       memory_used,
       submitted_at`,
    [
      userId,
      problemId,
      contestId,
      language,
      code,
      judgement.verdict,
      judgement.passed,
      judgement.total,
      judgement.time,
      judgement.memory,
      submittedAt.toISOString(),
    ]
  );

  // Preserve existing global DSA progress tracking.
  if (judgement.accepted) {
    await query(
      `INSERT INTO user_solved_problems (user_id, problem_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, problem_id) DO NOTHING`,
      [userId, problemId]
    );
  }

  let contestSolveTime = null;

  if (contestId && judgement.accepted) {
    // Find the first Accepted submission for this user and problem.
    const firstAccepted = await query(
      `SELECT MIN(submitted_at) AS first_solved_at
       FROM submissions
       WHERE user_id = $1
         AND problem_id = $2
         AND contest_id = $3
         AND LOWER(status) = 'accepted'`,
      [userId, problemId, contestId]
    );

    const firstSolvedAt = firstAccepted.rows[0].first_solved_at;

    if (firstSolvedAt) {
      contestSolveTime = Math.max(
        0,
        Math.floor(
          (new Date(firstSolvedAt).getTime() -
            new Date(contestStartTime).getTime()) /
            1000
        )
      );
    }
  }

  return {
    success: true,
    ...judgement,
    sampleOnly: tests.length === 1,
    submission: saved.rows[0],
    contest: contestId
      ? {
          contestId,
          solveTimeSeconds: contestSolveTime,
        }
      : null,
  };
}
