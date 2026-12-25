
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Save,
  Eye,
  EyeOff,
  LoaderCircle,
  Code2,
} from "lucide-react";

import {
  getAdminProblems,
  getAdminProblemById,
  createAdminProblem,
  updateAdminProblem,
  deleteAdminProblem,
} from "../services/adminProblemService";

import PageHeader from "../../components/ui/PageHeader";
import { DifficultyBadge } from "../../components/ui/Badge";

const emptyForm = {
  title: "",
  slug: "",
  difficulty: "Easy",
  topic: "",
  tags: "",
  description: "",
  inputFormat: "",
  outputFormat: "",
  constraints: "",
  sampleExplanation: "",
  starterCode: {
    cpp: "",
    java: "",
    python: "",
    javascript: "",
  },
  timeLimit: 5,
  memoryLimit: 128000,
  isPublished: false,
  tests: [
    {
      input: "",
      output: "",
      isSample: true,
    },
  ],
};

const inputClass =
  "w-full rounded-xl border border-line-strong bg-surface-2 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-brand focus:ring-2 focus:ring-brand/15";

const labelClass = "mb-1.5 block text-xs font-semibold text-ink-3";

function AdminProblems() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadProblems = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminProblems();
      setProblems(data);
    } catch (err) {
      setError(err.message || "Unable to load problems.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, []);

  useEffect(() => {
    if (!editorOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        setEditorOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [editorOpen, saving]);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateStarterCode = (language, value) => {
    setForm((prev) => ({
      ...prev,
      starterCode: {
        ...prev.starterCode,
        [language]: value,
      },
    }));
  };

  const updateTest = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      tests: prev.tests.map((test, i) =>
        i === index ? { ...test, [field]: value } : test
      ),
    }));
  };

  const addTest = () => {
    setForm((prev) => ({
      ...prev,
      tests: [
        ...prev.tests,
        {
          input: "",
          output: "",
          isSample: false,
        },
      ],
    }));
  };

  const removeTest = (index) => {
    setForm((prev) => {
      const tests = prev.tests.filter((_, i) => i !== index);

      if (!tests.some((test) => test.isSample) && tests.length > 0) {
        tests[0].isSample = true;
      }

      return { ...prev, tests };
    });
  };

  const openCreateEditor = () => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      starterCode: { ...emptyForm.starterCode },
      tests: [{ input: "", output: "", isSample: true }],
    });

    setEditorOpen(true);
  };

  const openEditEditor = async (problemId) => {
    try {
      setSaving(true);

      const data = await getAdminProblemById(problemId);

      setEditingId(problemId);

      setForm({
        ...emptyForm,
        ...data.problem,
        starterCode: {
          ...emptyForm.starterCode,
          ...(data.problem.starterCode || {}),
        },
        tests:
          data.tests.length > 0
            ? data.tests.map((test) => ({
                input: test.input ?? "",
                output: test.output ?? "",
                isSample: test.isSample,
              }))
            : [{ input: "", output: "", isSample: true }],
      });

      setEditorOpen(true);
    } catch (err) {
      window.alert(err.message || "Unable to load problem.");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.description.trim()) {
      window.alert("Title and description are required.");
      return;
    }

    if (!Array.isArray(form.tests) || form.tests.length === 0) {
      window.alert("Please add at least one test case.");
      return;
    }

    const invalidTestIndex = form.tests.findIndex(
      (test) =>
        typeof test.input !== "string" ||
        typeof test.output !== "string" ||
        !test.input.trim() ||
        !test.output.trim()
    );

    if (invalidTestIndex !== -1) {
      window.alert(
        `Test case ${invalidTestIndex + 1} must have both input and expected output.`
      );
      return;
    }

    if (!form.tests.some((test) => test.isSample)) {
      window.alert("Please configure at least one sample test case.");
      return;
    }

    const timeLimit = Number(form.timeLimit);
    const memoryLimit = Number(form.memoryLimit);

    if (!Number.isInteger(timeLimit) || timeLimit < 1 || timeLimit > 30) {
      window.alert("Time limit must be between 1 and 30 seconds.");
      return;
    }

    if (
      !Number.isInteger(memoryLimit) ||
      memoryLimit < 1024 ||
      memoryLimit > 512000
    ) {
      window.alert("Memory limit must be between 1024 and 512000 KB.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        slug:
          form.slug.trim() ||
          form.title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        timeLimit,
        memoryLimit,
        tests: form.tests.map((test) => ({
          input: test.input,
          output: test.output,
          isSample: Boolean(test.isSample),
        })),
      };

      if (editingId) {
        await updateAdminProblem(editingId, payload);
      } else {
        await createAdminProblem(payload);
      }

      setEditorOpen(false);
      setEditingId(null);

      await loadProblems();
    } catch (err) {
      window.alert(err.message || "Unable to save problem.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (problem) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${problem.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeleting(problem.id);

      await deleteAdminProblem(problem.id);
      await loadProblems();
    } catch (err) {
      window.alert(err.message || "Unable to delete problem.");
    } finally {
      setDeleting(null);
    }
  };

  const filteredProblems = problems.filter((problem) => {
    const value = search.toLowerCase();

    return (
      problem.title?.toLowerCase().includes(value) ||
      problem.slug?.toLowerCase().includes(value) ||
      problem.topic?.toLowerCase().includes(value)
    );
  });

  const editorModal = editorOpen
    ? createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setEditorOpen(false);
            }
          }}
        >
          <form
            onSubmit={handleSave}
            className="relative my-4 w-full max-w-4xl rounded-2xl border border-line bg-surface p-5 shadow-2xl sm:my-6 sm:p-7"
          >
            <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
              <div>
                <h2 className="text-xl font-bold text-ink">
                  {editingId ? "Edit problem" : "Create problem"}
                </h2>

                <p className="mt-1 text-xs text-ink-3">
                  Configure problem details and test cases.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
                className="rounded-lg p-2 text-ink-3 hover:bg-white/5 hover:text-ink"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6">
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-ink">
                  Basic information
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Problem title *</label>

                    <input
                      required
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      className={inputClass}
                      placeholder="Two Sum"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Slug</label>

                    <input
                      value={form.slug}
                      onChange={(e) => updateField("slug", e.target.value)}
                      className={inputClass}
                      placeholder="two-sum"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Difficulty *</label>

                    <select
                      value={form.difficulty}
                      onChange={(e) =>
                        updateField("difficulty", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Topic</label>

                    <input
                      value={form.topic}
                      onChange={(e) => updateField("topic", e.target.value)}
                      className={inputClass}
                      placeholder="Array, Hashing"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Tags</label>

                    <input
                      value={form.tags}
                      onChange={(e) => updateField("tags", e.target.value)}
                      className={inputClass}
                      placeholder="Array, HashMap, Beginner"
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-ink">
                  Problem statement
                </h3>

                {[
                  ["description", "Description *"],
                  ["inputFormat", "Input format"],
                  ["outputFormat", "Output format"],
                  ["constraints", "Constraints"],
                  ["sampleExplanation", "Sample explanation"],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className={labelClass}>{label}</label>

                    <textarea
                      required={field === "description"}
                      rows={field === "description" ? 6 : 3}
                      value={form[field]}
                      onChange={(e) => updateField(field, e.target.value)}
                      className={inputClass}
                      placeholder={`Enter ${label.toLowerCase()}...`}
                    />
                  </div>
                ))}
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-ink">
                      Test cases
                    </h3>

                    <p className="mt-1 text-xs text-ink-3">
                      Sample tests are visible to users. Hidden tests remain
                      private.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addTest}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                  >
                    <Plus size={14} />
                    Add test
                  </button>
                </div>

                {form.tests.map((test, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-line bg-surface-2 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-ink">
                        Test case {index + 1}
                      </span>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-ink-3">
                          <input
                            type="checkbox"
                            checked={test.isSample}
                            onChange={(e) =>
                              updateTest(index, "isSample", e.target.checked)
                            }
                          />
                          Public sample
                        </label>

                        {form.tests.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTest(index)}
                            className="text-danger hover:text-danger/70"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Input</label>

                        <textarea
                          rows={4}
                          value={test.input}
                          onChange={(e) =>
                            updateTest(index, "input", e.target.value)
                          }
                          className={inputClass}
                          placeholder="Test input..."
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Expected output</label>

                        <textarea
                          rows={4}
                          value={test.output}
                          onChange={(e) =>
                            updateTest(index, "output", e.target.value)
                          }
                          className={inputClass}
                          placeholder="Expected output..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-ink">
                  Starter code
                </h3>

                {["cpp", "java", "python", "javascript"].map((language) => (
                  <div key={language}>
                    <label className={labelClass}>
                      {language.toUpperCase()}
                    </label>

                    <textarea
                      rows={4}
                      value={form.starterCode[language] || ""}
                      onChange={(e) =>
                        updateStarterCode(language, e.target.value)
                      }
                      className={`${inputClass} font-mono text-xs`}
                      placeholder={`Enter ${language} starter code...`}
                    />
                  </div>
                ))}
              </section>

              <section className="space-y-4">
                <h3 className="text-sm font-bold text-ink">
                  Execution settings
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Time limit (seconds)
                    </label>

                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={form.timeLimit}
                      onChange={(e) =>
                        updateField("timeLimit", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Memory limit (KB)
                    </label>

                    <input
                      type="number"
                      min="1024"
                      max="512000"
                      value={form.memoryLimit}
                      onChange={(e) =>
                        updateField("memoryLimit", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              <label className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-4">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    updateField("isPublished", e.target.checked)
                  }
                  className="h-4 w-4 accent-brand"
                />

                <span>
                  <span className="block text-sm font-semibold text-ink">
                    Publish problem
                  </span>

                  <span className="mt-0.5 block text-xs text-ink-3">
                    Published problems appear on the public practice page.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-line pt-5 sm:flex-row">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                disabled={saving}
                className="rounded-xl border border-line-strong px-5 py-2.5 text-sm font-semibold text-ink-3 hover:text-ink"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}

                {editingId ? "Save changes" : "Create problem"}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader
          eyebrow="Administration"
          title="Manage"
          highlight="problems"
          description="Create, edit, publish and manage coding challenges."
          actions={
            <button
              onClick={openCreateEditor}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              <Plus size={17} />
              Create problem
            </button>
          }
        />

        <div className="card mt-6 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-ink">All problems</h2>

              <p className="mt-1 text-xs text-ink-3">
                {problems.length} total problems
              </p>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search problems..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              <button
                onClick={loadProblems}
                disabled={loading}
                title="Refresh"
                className="rounded-xl border border-line-strong px-3 text-ink-3 hover:text-ink"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">
              {error}

              <button
                onClick={loadProblems}
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-16">
              <LoaderCircle className="animate-spin text-brand" size={28} />
            </div>
          ) : filteredProblems.length === 0 ? (
            <div className="py-16 text-center">
              <Code2 className="mx-auto text-ink-3" size={32} />

              <h3 className="mt-3 font-semibold text-ink">
                No problems found
              </h3>

              <p className="mt-1 text-sm text-ink-3">
                Create your first coding problem to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-line bg-white/[0.02] text-[11px] uppercase tracking-wider text-ink-3">
                  <tr>
                    <th className="px-5 py-3">Problem</th>
                    <th className="px-4 py-3">Difficulty</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {filteredProblems.map((problem) => (
                    <tr
                      key={problem.id}
                      className="transition hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-ink">
                          {problem.title}
                        </p>

                        <p className="mt-1 text-xs text-ink-3">
                          {problem.slug}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <DifficultyBadge difficulty={problem.difficulty} />
                      </td>

                      <td className="px-4 py-4">
                        {problem.isPublished ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                            <Eye size={14} />
                            Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-3">
                            <EyeOff size={14} />
                            Draft
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditEditor(problem.id)}
                            disabled={saving}
                            title="Edit problem"
                            className="rounded-lg border border-line-strong p-2 text-ink-3 transition hover:border-brand hover:text-brand"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => handleDelete(problem)}
                            disabled={deleting === problem.id}
                            title="Delete problem"
                            className="rounded-lg border border-line-strong p-2 text-danger transition hover:bg-danger/10 disabled:opacity-50"
                          >
                            {deleting === problem.id ? (
                              <LoaderCircle
                                size={15}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {editorModal}
    </>
  );
}

export default AdminProblems;
