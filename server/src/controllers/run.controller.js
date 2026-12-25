
import { query } from "../config/database.js";
import { runCode } from "../services/judge0.service.js";
import { outputsMatch, verdictFromStatus } from "../services/judging.service.js";

export const runSample = async (req, res) => {
  try {
    const { problem_id, language, code } = req.body;

    if (!problem_id || !language || !code?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Problem ID, language and code are required.",
      });
    }

    const normalizedLanguage = String(language).trim().toLowerCase();

    if (!["javascript", "python", "java", "cpp"].includes(normalizedLanguage)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported language.",
      });
    }

    if (code.length > 64000) {
      return res.status(413).json({
        success: false,
        message: "Code is too long.",
      });
    }

    const result = await query(
      `SELECT pt.input, pt.output
       FROM problem_tests pt
       JOIN problems p ON p.id = pt.problem_id
       WHERE p.id = $1
         AND p.is_published = TRUE
         AND pt.is_sample = TRUE
       ORDER BY pt.position ASC
       LIMIT 1`,
      [problem_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Sample test case not found.",
      });
    }

    const test = result.rows[0];

    const execution = await runCode({
      code,
      language: normalizedLanguage,
      input: test.input,
    });

    const failedVerdict = verdictFromStatus(execution.statusId);

    const accepted =
      !failedVerdict &&
      outputsMatch(execution.output, test.output);

    return res.json({
      success: true,
      verdict: failedVerdict || (accepted ? "Accepted" : "Wrong Answer"),
      accepted,
      input: test.input,
      expected: test.output,
      actual: execution.output,
      error: execution.error,
      time: execution.time,
      memory: execution.memory,
    });
  } catch (error) {
    console.error("Run sample error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Code execution failed.",
    });
  }
};
