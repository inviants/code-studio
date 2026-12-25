
import { apiRequest } from "../../lib/api";

const CACHE_MS = 60 * 1000;

let cache = {
  at: 0,
  promise: null,
};

const normalizeProblem = (problem) => ({
  id: problem.id,
  title: problem.title || "",
  slug: problem.slug || "",
  difficulty: problem.difficulty || "",
  topic: problem.topic || "",
  tags: problem.tags || "",

  description: problem.description || "",
  inputFormat: problem.inputFormat || "",
  outputFormat: problem.outputFormat || "",
  constraints: problem.constraints || "",

  sampleInput: problem.sampleInput || "",
  sampleOutput: problem.sampleOutput || "",
  sampleExplanation: problem.sampleExplanation || "",

  starterCode: {
    cpp: problem.starterCode?.cpp || "",
    java: problem.starterCode?.java || "",
    python: problem.starterCode?.python || "",
    javascript: problem.starterCode?.javascript || "",
  },

  timeLimit: problem.timeLimit,
  memoryLimit: problem.memoryLimit,
});

const fetchProblems = async () => {
  const response = await apiRequest("/api/problems");

  if (!Array.isArray(response.problems)) {
    throw new Error("Invalid problems API response.");
  }

  return response.problems
    .map(normalizeProblem)
    .filter((problem) => problem.id && problem.slug && problem.title);
};

export const getProblems = ({ force = false } = {}) => {
  const fresh = cache.promise && Date.now() - cache.at < CACHE_MS;

  if (!force && fresh) {
    return cache.promise;
  }

  const promise = fetchProblems();

  cache = {
    at: Date.now(),
    promise,
  };

  promise.catch(() => {
    if (cache.promise === promise) {
      cache = {
        at: 0,
        promise: null,
      };
    }
  });

  return promise;
};

export const getProblemBySlug = async (slug) => {
  const problems = await getProblems();

  return (
    problems.find(
      (problem) =>
        problem.slug.toLowerCase() === String(slug).toLowerCase()
    ) || null
  );
};
