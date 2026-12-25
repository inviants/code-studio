
import { BookOpen, Construction } from "lucide-react";

export default function AdminProgrammingLanguages() {
  return (
    <div className="min-h-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Administration
          </p>

          <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
            Programming Languages
          </h1>

          <p className="mt-2 text-sm text-ink-3">
            Manage programming language courses and their content.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <BookOpen size={26} />
          </div>

          <h2 className="mt-5 text-lg font-semibold text-ink">
            Course Management
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-3">
            This section will let you create, edit and manage programming
            language courses. Course management features will be added later.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-medium text-ink-3">
            <Construction size={14} />
            Management features coming soon
          </div>
        </div>
      </div>
    </div>
  );
}
