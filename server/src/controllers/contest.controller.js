import { randomBytes } from "crypto";
import { pool, query } from "../config/database.js";

const makeContestCode = () =>
  randomBytes(4).toString("hex").toUpperCase();

const normalizeContestCode = (code) =>
  typeof code === "string" ? code.trim().toUpperCase() : "";

const makeSlug = (title, code) =>
  `${title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${code.toLowerCase()}`;

const sendError = (res, error, fallback) => {
  console.error(fallback, error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : fallback,
  });
};

// GET /api/contests
// Admins can see access codes. Students cannot.
export const getContests = async (req, res) => {
  try {
    const isAdmin = ["admin", "super_admin"].includes(req.user?.role);

    const result = await query(
      `SELECT
         c.id,
         c.title,
         c.slug,
         c.description,
         c.rules,
         c.start_time,
         c.end_time,
         c.created_by,
         c.created_at,
         c.updated_at,
         ${isAdmin ? "c.contest_code," : ""}
         COUNT(DISTINCT cp.id)::int AS problem_count,
         COALESCE(
           (
             SELECT ARRAY_AGG(p.slug ORDER BY cp2.position)
             FROM contest_problems cp2
             JOIN problems p ON p.id = cp2.problem_id
             WHERE cp2.contest_id = c.id
           ),
           ARRAY[]::text[]
         ) AS problem_slugs,
         COUNT(DISTINCT cr.id)::int AS participants
       FROM contests c
       LEFT JOIN contest_problems cp ON cp.contest_id = c.id
       LEFT JOIN contest_registrations cr ON cr.contest_id = c.id
       GROUP BY c.id
       ORDER BY c.start_time DESC`
    );

    res.json({ success: true, contests: result.rows });
  } catch (error) {
    sendError(res, error, "Unable to fetch contests.");
  }
};

// GET /api/contests/:contestId
export const getContestById = async (req, res) => {
  try {
    const { contestId } = req.params;

    const result = await query(
      `SELECT
         c.*,
         COUNT(DISTINCT cp.id)::int AS problem_count,
         COUNT(DISTINCT cr.id)::int AS participants
       FROM contests c
       LEFT JOIN contest_problems cp ON cp.contest_id = c.id
       LEFT JOIN contest_registrations cr ON cr.contest_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [contestId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contest not found.",
      });
    }

    const contest = result.rows[0];
    const isAdmin = ["admin", "super_admin"].includes(req.user?.role);

    if (!isAdmin) {
      const registration = await query(
        `SELECT 1
         FROM contest_registrations
         WHERE contest_id = $1 AND user_id = $2`,
        [contestId, req.user.id]
      );

      if (!registration.rows.length) {
        return res.status(403).json({
          success: false,
          message:
            "Enter the contest access code to join before viewing this contest.",
        });
      }
    }

    const hasStarted = new Date(contest.start_time) <= new Date();
    let problems = [];

    if (isAdmin || hasStarted) {
      const problemResult = await query(
        `SELECT
           p.id, p.title, p.slug, p.difficulty, cp.position
         FROM contest_problems cp
         JOIN problems p ON p.id = cp.problem_id
         WHERE cp.contest_id = $1
         ORDER BY cp.position ASC`,
        [contestId]
      );

      problems = problemResult.rows;
    }

    const { contest_code, ...safeContest } = contest;

    res.json({
      success: true,
      contest: { ...safeContest, problems },
    });
  } catch (error) {
    sendError(res, error, "Unable to fetch contest.");
  }
};

// POST /api/contests
export const createContest = async (req, res) => {
  const {
    title,
    description = "",
    rules = [],
    start_time,
    end_time,
    problem_ids = [],
  } = req.body || {};

  let requestedCode = normalizeContestCode(req.body?.contest_code);

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !start_time ||
    !end_time ||
    !Array.isArray(problem_ids) ||
    !Array.isArray(rules)
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Title, start time, end time, rules and problem IDs are required in the correct format.",
    });
  }

  if (requestedCode && !/^[A-Z0-9_-]{4,32}$/.test(requestedCode)) {
    return res.status(400).json({
      success: false,
      message:
        "Access code must be 4–32 characters and contain only letters, numbers, hyphens or underscores.",
    });
  }

  const start = new Date(start_time);
  const end = new Date(end_time);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Please provide valid contest dates. End time must be after start time.",
    });
  }

  if (new Set(problem_ids).size !== problem_ids.length) {
    return res.status(400).json({
      success: false,
      message: "Duplicate problems are not allowed.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (problem_ids.length) {
      const problems = await client.query(
        `SELECT id FROM problems
         WHERE id = ANY($1::uuid[])
           AND is_published = TRUE`,
        [problem_ids]
      );

      if (problems.rows.length !== problem_ids.length) {
        const error = new Error(
          "One or more selected problems are invalid or unpublished."
        );
        error.status = 400;
        throw error;
      }
    }

    let contestCode;
    let inserted;

    const attempts = requestedCode ? 1 : 5;

    for (let attempt = 0; attempt < attempts; attempt++) {
      contestCode = requestedCode || makeContestCode();

      inserted = await client.query(
        `INSERT INTO contests (
           title, slug, contest_code, description,
           rules, start_time, end_time, created_by
         )
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8)
         ON CONFLICT (contest_code) DO NOTHING
         RETURNING *`,
        [
          title.trim(),
          makeSlug(title, contestCode),
          contestCode,
          description,
          JSON.stringify(rules),
          start.toISOString(),
          end.toISOString(),
          req.user.id,
        ]
      );

      if (inserted.rows.length) break;

      if (requestedCode) {
        const error = new Error(
          "This contest access code is already in use. Please choose another code."
        );
        error.status = 409;
        throw error;
      }
    }

    if (!inserted?.rows.length) {
      const error = new Error(
        "Could not generate a unique contest code. Please try again."
      );
      error.status = 500;
      throw error;
    }

    const contest = inserted.rows[0];

    for (let index = 0; index < problem_ids.length; index++) {
      await client.query(
        `INSERT INTO contest_problems (contest_id, problem_id, position)
         VALUES ($1, $2, $3)`,
        [contest.id, problem_ids[index], index + 1]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Contest created successfully.",
      contest,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    sendError(res, error, "Unable to create contest.");
  } finally {
    client.release();
  }
};

// PATCH /api/contests/:contestId
export const updateContest = async (req, res) => {
  const { contestId } = req.params;

  const {
    title,
    description,
    rules,
    start_time,
    end_time,
    problem_ids,
  } = req.body || {};

  const codeWasProvided = Object.prototype.hasOwnProperty.call(
    req.body || {},
    "contest_code"
  );

  const requestedCode = codeWasProvided
    ? normalizeContestCode(req.body.contest_code)
    : undefined;

  if (
    codeWasProvided &&
    requestedCode &&
    !/^[A-Z0-9_-]{4,32}$/.test(requestedCode)
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Access code must be 4–32 characters and contain only letters, numbers, hyphens or underscores.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT * FROM contests WHERE id = $1 FOR UPDATE",
      [contestId]
    );

    if (!existing.rows.length) {
      const error = new Error("Contest not found.");
      error.status = 404;
      throw error;
    }

    const current = existing.rows[0];
    const nextTitle =
      title === undefined ? current.title : title.trim();

    const nextStart = start_time ?? current.start_time;
    const nextEnd = end_time ?? current.end_time;
    const nextRules = rules ?? current.rules;
    const nextCode =
      requestedCode === undefined
        ? current.contest_code
        : requestedCode || current.contest_code;

    if (
      typeof nextTitle !== "string" ||
      !nextTitle ||
      !Array.isArray(nextRules) ||
      new Date(nextEnd) <= new Date(nextStart) ||
      Number.isNaN(new Date(nextStart).getTime()) ||
      Number.isNaN(new Date(nextEnd).getTime())
    ) {
      const error = new Error("Invalid contest details.");
      error.status = 400;
      throw error;
    }

    if (problem_ids !== undefined && !Array.isArray(problem_ids)) {
      const error = new Error("Problem IDs must be an array.");
      error.status = 400;
      throw error;
    }

    if (Array.isArray(problem_ids)) {
      if (new Set(problem_ids).size !== problem_ids.length) {
        const error = new Error("Duplicate problems are not allowed.");
        error.status = 400;
        throw error;
      }

      if (problem_ids.length) {
        const validProblems = await client.query(
          `SELECT id FROM problems
           WHERE id = ANY($1::uuid[])
             AND is_published = TRUE`,
          [problem_ids]
        );

        if (validProblems.rows.length !== problem_ids.length) {
          const error = new Error(
            "One or more selected problems are invalid or unpublished."
          );
          error.status = 400;
          throw error;
        }
      }

      await client.query(
        "DELETE FROM contest_problems WHERE contest_id = $1",
        [contestId]
      );

      for (let index = 0; index < problem_ids.length; index++) {
        await client.query(
          `INSERT INTO contest_problems (contest_id, problem_id, position)
           VALUES ($1, $2, $3)`,
          [contestId, problem_ids[index], index + 1]
        );
      }
    }

    const updated = await client.query(
      `UPDATE contests
       SET title = $1,
           slug = $2,
           contest_code = $3,
           description = $4,
           rules = $5::jsonb,
           start_time = $6,
           end_time = $7,
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [
        nextTitle,
        makeSlug(nextTitle, nextCode),
        nextCode,
        description ?? current.description,
        JSON.stringify(nextRules),
        new Date(nextStart).toISOString(),
        new Date(nextEnd).toISOString(),
        contestId,
      ]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Contest updated successfully.",
      contest: updated.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      error.status = 409;
      error.message =
        "This contest access code is already in use. Please choose another code.";
    }

    sendError(res, error, "Unable to update contest.");
  } finally {
    client.release();
  }
};

// DELETE /api/contests/:contestId
export const deleteContest = async (req, res) => {
  try {
    const result = await query(
      "DELETE FROM contests WHERE id = $1 RETURNING id",
      [req.params.contestId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contest not found.",
      });
    }

    res.json({
      success: true,
      message: "Contest deleted successfully.",
    });
  } catch (error) {
    sendError(res, error, "Unable to delete contest.");
  }
};

// POST /api/contests/join
export const joinContest = async (req, res) => {
  try {
    const code = normalizeContestCode(req.body?.contest_code);

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Enter a contest code.",
      });
    }

    const contestResult = await query(
      `SELECT id, end_time
       FROM contests
       WHERE contest_code = $1`,
      [code]
    );

    if (!contestResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Invalid contest code.",
      });
    }

    const contest = contestResult.rows[0];

    if (new Date(contest.end_time) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "This contest has already ended.",
      });
    }

    await query(
      `INSERT INTO contest_registrations (contest_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (contest_id, user_id) DO NOTHING`,
      [contest.id, req.user.id]
    );

    res.json({
      success: true,
      message: "You have joined the contest.",
      contest_id: contest.id,
    });
  } catch (error) {
    sendError(res, error, "Unable to join contest.");
  }
};

// GET /api/contests/my-registrations
export const getMyContestRegistrations = async (req, res) => {
  try {
    const result = await query(
      `SELECT contest_id
       FROM contest_registrations
       WHERE user_id = $1`,
      [req.user.id]
    );

    res.json({
      success: true,
      registeredIds: result.rows.map((row) => String(row.contest_id)),
    });
  } catch (error) {
    sendError(res, error, "Unable to fetch your contest registrations.");
  }
};

// GET /api/contests/:contestId/participants
export const getContestParticipants = async (req, res) => {
  try {
    const { contestId } = req.params;

    const contestResult = await query(
      "SELECT id FROM contests WHERE id = $1",
      [contestId]
    );

    if (!contestResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contest not found.",
      });
    }

    const result = await query(
      `SELECT
         u.id AS user_id,
         u.full_name,
         u.username,
         u.email
       FROM contest_registrations cr
       JOIN app_users u ON u.id = cr.user_id
       WHERE cr.contest_id = $1
       ORDER BY u.full_name ASC`,
      [contestId]
    );

    res.json({
      success: true,
      participants: result.rows,
      total: result.rows.length,
    });
  } catch (error) {
    sendError(res, error, "Unable to fetch contest participants.");
  }
};

// GET /api/contests/:contestId/leaderboard
export const getContestLeaderboard = async (req, res) => {
  try {
    const { contestId } = req.params;

    const contestResult = await query(
      "SELECT id, start_time, end_time FROM contests WHERE id = $1",
      [contestId]
    );

    if (!contestResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Contest not found.",
      });
    }

    const result = await query(
      `WITH first_accepted AS (
         SELECT DISTINCT ON (s.user_id, s.problem_id)
           s.user_id,
           s.problem_id,
           s.submitted_at,
           p.title AS problem_title,
           p.difficulty,
           EXTRACT(
             EPOCH FROM (s.submitted_at - c.start_time)
           )::int AS solve_time_seconds
         FROM submissions s
         JOIN problems p ON p.id = s.problem_id
         JOIN contests c ON c.id = s.contest_id
         WHERE s.contest_id = $1
           AND LOWER(s.status) = 'accepted'
           AND s.submitted_at >= c.start_time
           AND s.submitted_at <= c.end_time
         ORDER BY s.user_id, s.problem_id, s.submitted_at ASC
       ),
       scores AS (
         SELECT
           user_id,
           COUNT(*)::int AS solved_count,
           SUM(
             CASE LOWER(difficulty)
               WHEN 'easy' THEN 1
               WHEN 'medium' THEN 2
               WHEN 'hard' THEN 4
               ELSE 0
             END
           )::int AS points,
           SUM(solve_time_seconds)::int AS total_solve_time_seconds,
           MAX(submitted_at) AS last_solved_at,
           JSONB_AGG(
             JSONB_BUILD_OBJECT(
               'problem_id', problem_id,
               'problem_title', problem_title,
               'difficulty', difficulty,
               'solved_at', submitted_at,
               'solve_time_seconds', solve_time_seconds
             )
             ORDER BY submitted_at
           ) AS solved_problems
         FROM first_accepted
         GROUP BY user_id
       )
       SELECT
         u.id AS user_id,
         u.full_name,
         u.username,
         COALESCE(sc.points, 0)::int AS points,
         COALESCE(sc.solved_count, 0)::int AS solved_count,
         COALESCE(sc.total_solve_time_seconds, 0)::int
           AS total_solve_time_seconds,
         sc.last_solved_at,
         COALESCE(sc.solved_problems, '[]'::jsonb) AS solved_problems,
         DENSE_RANK() OVER (
           ORDER BY COALESCE(sc.points, 0) DESC
         )::int AS rank
       FROM contest_registrations cr
       JOIN app_users u ON u.id = cr.user_id
       LEFT JOIN scores sc ON sc.user_id = cr.user_id
       WHERE cr.contest_id = $1
       ORDER BY points DESC, u.username ASC`,
      [contestId]
    );

    res.json({
      success: true,
      leaderboard: result.rows,
    });
  } catch (error) {
    sendError(res, error, "Unable to fetch contest leaderboard.");
  }
};