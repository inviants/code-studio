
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
});

export const getPublishedProblems = async (req, res) => {
  try {
    const result = await query(
      `SELECT
        id,
        title,
        slug,
        difficulty,
        topic,
        tags,
        description,
        input_format,
        output_format,
        constraints,
        sample_input,
        sample_output,
        sample_explanation,
        starter_code,
        time_limit,
        memory_limit
      FROM problems
      WHERE is_published = TRUE
      ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      problems: result.rows.map(normalizeProblem),
    });
  } catch (error) {
    console.error("Get problems error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch problems.",
    });
  }
};

export const getProblemBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const result = await query(
      `SELECT
        id,
        title,
        slug,
        difficulty,
        topic,
        tags,
        description,
        input_format,
        output_format,
        constraints,
        sample_input,
        sample_output,
        sample_explanation,
        starter_code,
        time_limit,
        memory_limit
      FROM problems
      WHERE slug = $1 AND is_published = TRUE
      LIMIT 1`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Problem not found.",
      });
    }

    return res.status(200).json({
      success: true,
      problem: normalizeProblem(result.rows[0]),
    });
  } catch (error) {
    console.error("Get problem error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch problem.",
    });
  }
};
