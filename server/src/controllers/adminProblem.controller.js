
import { query } from "../config/database.js";

const normalizeProblem = (row) => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  difficulty: row.difficulty,
  topic: row.topic || "",
  tags: row.tags || "",
  description: row.description,
  inputFormat: row.input_format || "",
  outputFormat: row.output_format || "",
  constraints: row.constraints || "",
  sampleInput: row.sample_input || "",
  sampleOutput: row.sample_output || "",
  sampleExplanation: row.sample_explanation || "",
  starterCode: row.starter_code || {},
  timeLimit: row.time_limit,
  memoryLimit: row.memory_limit,
  isPublished: row.is_published,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const normalizeTest = (row) => ({
  id: row.id,
  input: row.input,
  output: row.output,
  isSample: row.is_sample,
  position: row.position,
});

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const validateProblem = (body) => {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const difficulty = body.difficulty;

  if (!title || title.length > 200) {
    return "Title is required and must be at most 200 characters.";
  }

  if (!description) {
    return "Problem description is required.";
  }

  if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
    return "Difficulty must be Easy, Medium, or Hard.";
  }

  if (body.starterCode !== undefined) {
    if (
      !body.starterCode ||
      typeof body.starterCode !== "object" ||
      Array.isArray(body.starterCode)
    ) {
      return "Starter code must be an object.";
    }

    for (const language of ["cpp", "java", "python", "javascript"]) {
      if (
        body.starterCode[language] !== undefined &&
        typeof body.starterCode[language] !== "string"
      ) {
        return `Starter code for ${language} must be a string.`;
      }
    }
  }

  return null;
};

const normalizeTests = (tests) => {
  if (tests === undefined) return [];

  if (!Array.isArray(tests)) {
    throw Object.assign(new Error("Test cases must be an array."), {
      status: 400,
    });
  }

  if (tests.length > 200) {
    throw Object.assign(new Error("A problem can have at most 200 test cases."), {
      status: 400,
    });
  }

  let sampleCount = 0;

  return tests.map((test, index) => {
    if (
      !test ||
      typeof test.input !== "string" ||
      typeof test.output !== "string"
    ) {
      throw Object.assign(
        new Error(`Test case ${index + 1} must contain string input and output.`),
        { status: 400 }
      );
    }

    const isSample = Boolean(test.isSample);

    if (isSample) sampleCount += 1;

    return {
      input: test.input,
      output: test.output,
      isSample,
      position: index + 1,
    };
  }).map((test) => test);
};

const replaceTests = async (client, problemId, tests) => {
  await client.query(
    "DELETE FROM problem_tests WHERE problem_id = $1",
    [problemId]
  );

  for (const test of tests) {
    await client.query(
      `INSERT INTO problem_tests
       (problem_id, input, output, is_sample, position)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        problemId,
        test.input,
        test.output,
        test.isSample,
        test.position,
      ]
    );
  }

  const sample = tests.find((test) => test.isSample);

  await client.query(
    `UPDATE problems
     SET sample_input = $1,
         sample_output = $2,
         updated_at = NOW()
     WHERE id = $3`,
    [sample?.input || "", sample?.output || "", problemId]
  );
};

export const getAdminProblems = async (req, res) => {
  try {
    const result = await query(
      `SELECT *
       FROM problems
       ORDER BY created_at DESC`
    );

    return res.json({
      success: true,
      problems: result.rows.map(normalizeProblem),
    });
  } catch (error) {
    console.error("Get admin problems error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch problems.",
    });
  }
};

export const getAdminProblemById = async (req, res) => {
  try {
    const result = await query(
      `SELECT *
       FROM problems
       WHERE id = $1
       LIMIT 1`,
      [req.params.problemId]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Problem not found.",
      });
    }

    const testsResult = await query(
      `SELECT id, input, output, is_sample, position
       FROM problem_tests
       WHERE problem_id = $1
       ORDER BY position ASC`,
      [req.params.problemId]
    );

    return res.json({
      success: true,
      problem: normalizeProblem(result.rows[0]),
      tests: testsResult.rows.map(normalizeTest),
    });
  } catch (error) {
    console.error("Get admin problem error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch problem details.",
    });
  }
};

export const createProblem = async (req, res) => {
  const validationError = validateProblem(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const client = await (await import("../config/database.js")).pool.connect();

  try {
    const {
      title,
      difficulty,
      topic = "",
      tags = "",
      description,
      inputFormat = "",
      outputFormat = "",
      constraints = "",
      sampleExplanation = "",
      starterCode = {},
      timeLimit = 5,
      memoryLimit = 128000,
      isPublished = false,
      tests = [],
    } = req.body;

    const slug = slugify(req.body.slug || title);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "A valid problem slug is required.",
      });
    }

    const normalizedTests = normalizeTests(tests);

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO problems (
        title, slug, difficulty, topic, tags,
        description, input_format, output_format, constraints,
        sample_explanation, starter_code, time_limit, memory_limit,
        is_published, created_by
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11, $12, $13,
        $14, $15
      )
      RETURNING *`,
      [
        title.trim(),
        slug,
        difficulty,
        topic,
        tags,
        description.trim(),
        inputFormat,
        outputFormat,
        constraints,
        sampleExplanation,
        JSON.stringify(starterCode),
        timeLimit,
        memoryLimit,
        Boolean(isPublished),
        req.user.id,
      ]
    );

    const problem = result.rows[0];

    await replaceTests(client, problem.id, normalizedTests);

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Problem created successfully.",
      problem: normalizeProblem(problem),
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create problem error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.code === "23505"
          ? "A problem with this slug already exists."
          : error.message || "Unable to create problem.",
    });
  } finally {
    client.release();
  }
};

export const updateProblem = async (req, res) => {
  const validationError = validateProblem(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const client = await (await import("../config/database.js")).pool.connect();

  try {
    const {
      title,
      difficulty,
      topic = "",
      tags = "",
      description,
      inputFormat = "",
      outputFormat = "",
      constraints = "",
      sampleExplanation = "",
      starterCode = {},
      timeLimit = 5,
      memoryLimit = 128000,
      isPublished = false,
      tests,
    } = req.body;

    const slug = slugify(req.body.slug || title);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "A valid problem slug is required.",
      });
    }

    const normalizedTests =
      tests === undefined ? undefined : normalizeTests(tests);

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE problems
       SET title = $1,
           slug = $2,
           difficulty = $3,
           topic = $4,
           tags = $5,
           description = $6,
           input_format = $7,
           output_format = $8,
           constraints = $9,
           sample_explanation = $10,
           starter_code = $11,
           time_limit = $12,
           memory_limit = $13,
           is_published = $14,
           updated_at = NOW()
       WHERE id = $15
       RETURNING *`,
      [
        title.trim(),
        slug,
        difficulty,
        topic,
        tags,
        description.trim(),
        inputFormat,
        outputFormat,
        constraints,
        sampleExplanation,
        JSON.stringify(starterCode),
        timeLimit,
        memoryLimit,
        Boolean(isPublished),
        req.params.problemId,
      ]
    );

    if (!result.rows[0]) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Problem not found.",
      });
    }

    if (normalizedTests !== undefined) {
      await replaceTests(client, req.params.problemId, normalizedTests);
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Problem updated successfully.",
      problem: normalizeProblem(result.rows[0]),
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update problem error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.code === "23505"
          ? "A problem with this slug already exists."
          : error.message || "Unable to update problem.",
    });
  } finally {
    client.release();
  }
};

export const deleteProblem = async (req, res) => {
  try {
    const result = await query(
      `DELETE FROM problems
       WHERE id = $1
       RETURNING id`,
      [req.params.problemId]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Problem not found.",
      });
    }

    return res.json({
      success: true,
      message: "Problem deleted successfully.",
    });
  } catch (error) {
    console.error("Delete problem error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete problem.",
    });
  }
};
