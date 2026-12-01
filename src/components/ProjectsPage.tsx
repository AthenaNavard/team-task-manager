import { type FormEvent, useState } from "react";
import type { Project, Task } from "../types";

interface ProjectsPageProps {
  projects: Project[];
  tasks: Task[];
  onCreateProject: (
    title: string,
    description: string,
    createdAt: string,
  ) => { ok: boolean; message: string };
  onOpenProject: (projectId: string) => void;
}

export function ProjectsPage({
  projects,
  tasks,
  onCreateProject,
  onOpenProject,
}: ProjectsPageProps) {
  const todayDefault = new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [createdAt, setCreatedAt] = useState(todayDefault);
  const [formError, setFormError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError("لطفاً عنوان پروژه را حداقل ۲ حرف وارد کنید.");
      return;
    }

    if (!createdAt) {
      setFormError("لطفاً تاریخ ایجاد پروژه را مشخص کنید.");
      return;
    }

    const result = onCreateProject(title, description, createdAt);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setTitle("");
    setDescription("");
    setCreatedAt(new Date().toISOString().slice(0, 10));
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-neutral-950 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">پروژه‌های تیم</h1>
          <p className="mt-1 text-sm text-neutral-600">
            پروژه جدید بسازید یا وارد هر پروژه شوید تا تسک‌های آن را مدیریت
            کنید.
          </p>
        </div>
        <div className="text-sm font-medium tabular-nums">
          تعداد پروژه‌ها: {projects.length}
        </div>
      </div>

      <section
        aria-label="ساخت پروژه جدید"
        className="border border-neutral-950 p-5 sm:p-6 bg-white"
      >
        <h2 className="text-base font-bold mb-4">ساخت پروژه جدید</h2>

        {formError && (
          <div
            role="alert"
            className="mb-4 border border-neutral-950 bg-neutral-950 text-white px-3.5 py-2.5 text-sm"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="project-title"
                className="block text-sm font-medium mb-1.5"
              >
                عنوان پروژه
              </label>
              <input
                id="project-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: بازطراحی صفحه فرود"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="project-created-at"
                className="block text-sm font-medium mb-1.5"
              >
                تاریخ ایجاد
              </label>
              <input
                id="project-created-at"
                type="date"
                dir="ltr"
                value={createdAt}
                onChange={(e) => setCreatedAt(e.target.value)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="project-description"
              className="block text-sm font-medium mb-1.5"
            >
              توضیح پروژه
            </label>
            <textarea
              id="project-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="شرح کوتاه هدف و محدوده پروژه..."
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="border border-neutral-950 bg-neutral-950 text-white px-5 py-2 text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            ثبت پروژه
          </button>
        </form>
      </section>

      <section aria-label="فهرست پروژه‌ها" className="space-y-4">
        <h2 className="text-base font-bold">فهرست پروژه‌ها</h2>

        {projects.length === 0 ? (
          <div className="border border-neutral-300 p-8 text-center text-sm text-neutral-600">
            هنوز هیچ پروژه‌ای ساخته نشده است. از فرم بالا اولین پروژه را ایجاد
            کنید.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((project) => {
              const projectTasks = tasks.filter(
                (t) => t.projectId === project.id,
              );
              const doneCount = projectTasks.filter(
                (t) => t.status === "done",
              ).length;

              return (
                <article
                  key={project.id}
                  className="border border-neutral-950 p-5 bg-white flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-neutral-950">
                        {project.title}
                      </h3>
                      <span
                        className="text-xs text-neutral-600 tabular-nums shrink-0"
                        dir="ltr"
                      >
                        {project.createdAt}
                      </span>
                    </div>

                    <p className="text-sm text-neutral-700 leading-6">
                      {project.description || "بدون توضیح ثبت‌شده"}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-neutral-200 flex items-center justify-between gap-3">
                    <span className="text-xs text-neutral-600 tabular-nums">
                      تسک‌ها: {projectTasks.length} (انجام‌شده: {doneCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="border border-neutral-950 px-3.5 py-1.5 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
                    >
                      ورود به پروژه
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
