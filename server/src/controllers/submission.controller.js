
import { query } from "../config/database.js";
import { submitSolution } from "../services/submission.service.js";

export const submitCode = async (req, res) => {
  try {
    const result = await submitSolution(req.user.id, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error("Submission error:", error);

    return res.status(error.status || 500).json({
      success: false,
      error: error.status
        ? error.message
        : "Unable to process submission. Please try again.",
    });
  }
};

// Practice progress only
export const getMyProgress = async (req, res) => {
  try {
    const userId = req.user.id;

    const [solvedResult, attemptedResult, statsResult, recentResult] =
      await Promise.all([
        query(
          `SELECT DISTINCT problem_id
           FROM submissions
           WHERE user_id = $1
             AND contest_id IS NULL
             AND status = 'Accepted'`,
          [userId]
        ),

        query(
          `SELECT DISTINCT problem_id
           FROM submissions
           WHERE user_id = $1
             AND contest_id IS NULL`,
          [userId]
        ),

        query(
          `SELECT
             COUNT(*)::INTEGER AS total_submissions,
             COUNT(*) FILTER (
               WHERE status = 'Accepted'
             )::INTEGER AS accepted_submissions
           FROM submissions
           WHERE user_id = $1
             AND contest_id IS NULL`,
          [userId]
        ),

        query(
          `SELECT
             s.id,
             s.problem_id,
             p.title AS problem_title,
             p.slug AS problem_slug,
             s.language,
             s.status,
             s.passed,
             s.total,
             s.submitted_at
           FROM submissions s
           JOIN problems p ON p.id = s.problem_id
           WHERE s.user_id = $1
             AND s.contest_id IS NULL
           ORDER BY s.submitted_at DESC
           LIMIT 5`,
          [userId]
        ),
      ]);

    return res.json({
      success: true,
      progress: {
        solvedIds: solvedResult.rows.map((row) => row.problem_id),
        attemptedIds: attemptedResult.rows.map((row) => row.problem_id),
        totalSubmissions: statsResult.rows[0].total_submissions,
        acceptedSubmissions: statsResult.rows[0].accepted_submissions,
        recentSubmissions: recentResult.rows,
      },
    });
  } catch (error) {
    console.error("Progress fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your progress.",
    });
  }
};

// Problem submissions: practice or a specific contest
export const getProblemSubmissions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { problemId } = req.params;
    const { contestId } = req.query;

    if (!problemId) {
      return res.status(400).json({
        success: false,
        message: "Problem ID is required.",
      });
    }

    const result = contestId
      ? await query(
          `SELECT
             id,
             problem_id,
             contest_id,
             language,
             status,
             passed,
             total,
             execution_time,
             memory_used,
             submitted_at,
             code
           FROM submissions
           WHERE user_id = $1
             AND problem_id = $2
             AND contest_id = $3
           ORDER BY submitted_at DESC`,
          [userId, problemId, contestId]
        )
      : await query(
          `SELECT
             id,
             problem_id,
             contest_id,
             language,
             status,
             passed,
             total,
             execution_time,
             memory_used,
             submitted_at,
             code
           FROM submissions
           WHERE user_id = $1
             AND problem_id = $2
             AND contest_id IS NULL
           ORDER BY submitted_at DESC`,
          [userId, problemId]
        );

    return res.json({
      success: true,
      submissions: result.rows,
    });
  } catch (error) {
    console.error("Problem submission history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load submission history.",
    });
  }
};

// General submission history: practice by default, contest when contestId is supplied
export const getSubmissionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { contestId } = req.query;

    const result = contestId
      ? await query(
          `SELECT
             s.id,
             s.problem_id,
             s.contest_id,
             p.title AS problem_title,
             p.slug AS problem_slug,
             s.language,
             s.status,
             s.passed,
             s.total,
             s.execution_time,
             s.memory_used,
             s.submitted_at
           FROM submissions s
           JOIN problems p ON p.id = s.problem_id
           WHERE s.user_id = $1
             AND s.contest_id = $2
           ORDER BY s.submitted_at DESC`,
          [userId, contestId]
        )
      : await query(
          `SELECT
             s.id,
             s.problem_id,
             s.contest_id,
             p.title AS problem_title,
             p.slug AS problem_slug,
             s.language,
             s.status,
             s.passed,
             s.total,
             s.execution_time,
             s.memory_used,
             s.submitted_at
           FROM submissions s
           JOIN problems p ON p.id = s.problem_id
           WHERE s.user_id = $1
             AND s.contest_id IS NULL
           ORDER BY s.submitted_at DESC`,
          [userId]
        );

    return res.json({
      success: true,
      submissions: result.rows,
    });
  } catch (error) {
    console.error("Submission history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load submission history.",
    });
  }
};

// Public global leaderboard
export const getLeaderboard = async (req, res) => {
  try {
    const result = await query(
      `WITH solved_problems AS (
         SELECT DISTINCT
           s.user_id,
           s.problem_id,
           LOWER(p.difficulty) AS difficulty
         FROM submissions s
         JOIN problems p ON p.id = s.problem_id
         WHERE s.status = 'Accepted'
       ),
       user_scores AS (
         SELECT
           user_id,
           COUNT(*)::INTEGER AS solved_count,
           SUM(
             CASE
               WHEN difficulty = 'easy' THEN 1
               WHEN difficulty = 'medium' THEN 2
               WHEN difficulty = 'hard' THEN 4
               ELSE 0
             END
           )::INTEGER AS points
         FROM solved_problems
         GROUP BY user_id
       ),
       ranked_users AS (
         SELECT
           u.id,
           u.username,
           u.full_name,
           COALESCE(us.points, 0)::INTEGER AS points,
           COALESCE(us.solved_count, 0)::INTEGER AS solved_count
         FROM app_users u
         LEFT JOIN user_scores us ON us.user_id = u.id
       )
       SELECT
         id,
         username,
         full_name,
         points,
         solved_count,
         RANK() OVER (
           ORDER BY points DESC, solved_count DESC
         )::INTEGER AS rank
       FROM ranked_users
       ORDER BY points DESC, solved_count DESC, full_name ASC`,
      []
    );

    return res.json({
      success: true,
      leaderboard: result.rows,
    });
  } catch (error) {
    console.error("Leaderboard fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load leaderboard.",
    });
  }
};
