
import { apiRequest } from "../../lib/api";

export async function getAdminProblems() {
  const data = await apiRequest("/api/admin/problems");

  return data.problems || [];
}

export async function getAdminProblemById(problemId) {
  const data = await apiRequest(`/api/admin/problems/${problemId}`);

  return {
    problem: data.problem,
    tests: data.tests || [],
  };
}

export async function createAdminProblem(problem) {
  return apiRequest("/api/admin/problems", {
    method: "POST",
    body: JSON.stringify(problem),
  });
}

export async function updateAdminProblem(problemId, problem) {
  return apiRequest(`/api/admin/problems/${problemId}`, {
    method: "PUT",
    body: JSON.stringify(problem),
  });
}

export async function deleteAdminProblem(problemId) {
  return apiRequest(`/api/admin/problems/${problemId}`, {
    method: "DELETE",
  });
}
