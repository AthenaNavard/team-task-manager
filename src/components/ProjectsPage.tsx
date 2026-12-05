// ============================================================================
// فایل: ProjectsPage.tsx
// نقش: صفحه‌ی «فهرست پروژه‌ها» + فرم ساخت پروژه‌ی جدید
// ----------------------------------------------------------------------------
// این کامپوننت یک «Presentational Component» است؛ یعنی:
//   - داده را از طریق props دریافت می‌کند.
//   - منطق کسب‌وکار سنگین (ساخت آبجکت، ذخیره‌سازی) را به App واگذار می‌کند.
//   - فقط اعتبارسنجی سطح فرم (مانند طول عنوان و وجود تاریخ) را انجام می‌دهد.
//
// دو بخش اصلی دارد:
//   1) فرم ساخت پروژه‌ی جدید (بالای صفحه)
//   2) شبکه‌ی کارت‌های پروژه‌ها با نوار پیشرفت (پایین صفحه)
// ============================================================================

import { type FormEvent, useState } from "react";
import { motion } from "motion/react";
import { fadeUpItem, staggerContainer } from "../motion";
import type { Project, Task } from "../types";

// ============================================================================
// تعریف interface برای props
// ----------------------------------------------------------------------------
// استفاده از interface به‌جای type اینجا مرسوم است چون قرارداد کامپوننت
// را به‌صورت قابل توسعه و خوانا تعریف می‌کند.
// ============================================================================

interface ProjectsPageProps {
  /** فهرست همه‌ی پروژه‌ها */
  projects: Project[];

  /** فهرست همه‌ی تسک‌ها (برای محاسبه‌ی پیشرفت هر پروژه) */
  tasks: Task[];

  /**
   * تابع ساخت پروژه‌ی جدید.
   * خروجی شامل ok (موفقیت) و message (پیام برای نمایش) است.
   */
  onCreateProject: (
    title: string,
    description: string,
    createdAt: string,
  ) => { ok: boolean; message: string };

  /** تابع باز کردن صفحه‌ی جزئیات یک پروژه */
  onOpenProject: (projectId: string) => void;
}

// ============================================================================
// کامپوننت اصلی
// ============================================================================

export function ProjectsPage({
  projects,
  tasks,
  onCreateProject,
  onOpenProject,
}: ProjectsPageProps) {
  // --------------------------------------------------------------------------
  // ۱) مقدار پیش‌فرض تاریخ (امروز) به فرمت YYYY-MM-DD
  // --------------------------------------------------------------------------
  // از toISOString استفاده می‌کنیم چون input[type="date"] دقیقاً همین
  // فرمت را انتظار دارد. slice(0, 10) بخش تاریخ را جدا می‌کند.
  const todayDefault = new Date().toISOString().slice(0, 10);

  // --------------------------------------------------------------------------
  // ۲) وضعیت‌های فرم (Form State)
  // --------------------------------------------------------------------------

  /** عنوان پروژه */
  const [title, setTitle] = useState("");

  /** توضیح پروژه */
  const [description, setDescription] = useState("");

  /** تاریخ ایجاد پروژه (پیش‌فرض: امروز) */
  const [createdAt, setCreatedAt] = useState(todayDefault);

  /** پیام خطای اعتبارسنجی فرم (null یعنی خطایی نیست) */
  const [formError, setFormError] = useState<string | null>(null);

  // --------------------------------------------------------------------------
  // ۳) مدیریت ارسال فرم (Submit Handler)
  // --------------------------------------------------------------------------
  /**
   * هنگام ارسال فرم:
   *   1) جلوگیری از رفتار پیش‌فرض مرورگر (رفرش صفحه)
   *   2) پاک کردن خطای قبلی
   *   3) اعتبارسنجی: عنوان حداقل ۲ حرف + وجود تاریخ
   *   4) فراخوانی onCreateProject و مدیریت نتیجه
   *   5) در صورت موفقیت: پاک کردن فرم و بازگرداندن تاریخ به امروز
   */
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    // --- اعتبارسنجی عنوان
    if (title.trim().length < 2) {
      setFormError("لطفاً عنوان پروژه را حداقل ۲ حرف وارد کنید.");
      return;
    }

    // --- اعتبارسنجی تاریخ
    if (!createdAt) {
      setFormError("لطفاً تاریخ ایجاد پروژه را مشخص کنید.");
      return;
    }

    // --- فراخوانی تابع والد
    const result = onCreateProject(title, description, createdAt);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    // --- پاک‌سازی فرم پس از موفقیت
    setTitle("");
    setDescription("");
    setCreatedAt(new Date().toISOString().slice(0, 10));
  }

  // ==========================================================================
  // ۴) رندر
  // ==========================================================================
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="space-y-8"
    >
      {/* ----------------------------------------------------------------
          سربرگ صفحه: عنوان، توضیح و شمارنده‌ی پروژه‌ها
         ---------------------------------------------------------------- */}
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

      {/* ----------------------------------------------------------------
          بخش فرم ساخت پروژه‌ی جدید
         ---------------------------------------------------------------- */}
      <section
        aria-label="ساخت پروژه جدید"
        className="border border-neutral-950 p-5 sm:p-6 bg-white"
      >
        <h2 className="text-base font-bold mb-4">ساخت پروژه جدید</h2>

        {/* نمایش خطای اعتبارسنجی (aria alert برای دسترسی‌پذیری) */}
        {formError && (
          <div
            role="alert"
            className="mb-4 w-full border border-neutral-950 bg-neutral-950 text-white px-3.5 py-2.5 text-sm flex items-center justify-between gap-6"
          >
            <span>{formError}</span>
            <button
              type="button"
              onClick={() => setFormError(null)}
              aria-label="بستن پیام خطا"
              className=" border border-white/40 px-2.5 py-0.5 text-xs font-medium hover:bg-white hover:text-neutral-950 transition-colors cursor-pointer shrink-0"
            >
              بستن
            </button>
          </div>
        )}

        {/* noValidate: اعتبارسنجی سفارشی خودمان را جایگزین مرورگر می‌کنیم */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* ردیف اول: عنوان (۲ ستون) + تاریخ (۱ ستون) */}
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
              {/* dir="ltr" برای نمایش صحیح تاریخ میلادی/عددی */}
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

          {/* ردیف دوم: توضیح پروژه (textarea) */}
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

      {/* ----------------------------------------------------------------
          بخش فهرست پروژه‌ها
         ---------------------------------------------------------------- */}
      <section aria-label="فهرست پروژه‌ها" className="space-y-4">
        <h2 className="text-base font-bold">فهرست پروژه‌ها</h2>

        {/* حالت خالی: هیچ پروژه‌ای وجود ندارد */}
        {projects.length === 0 ? (
          <div className="border border-neutral-300 p-8 text-center text-sm text-neutral-600">
            هنوز هیچ پروژه‌ای ساخته نشده است. از فرم بالا اولین پروژه را ایجاد
            کنید.
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {projects.map((project) => {
              // --- محاسبه‌ی آمار تسک‌های این پروژه
              const projectTasks = tasks.filter(
                (t) => t.projectId === project.id,
              );
              const totalCount = projectTasks.length;
              const doneCount = projectTasks.filter(
                (t) => t.status === "done",
              ).length;
              const inProgressCount = projectTasks.filter(
                (t) => t.status === "in_progress",
              ).length;

              // --- محاسبه‌ی درصدها (با محافظت در برابر تقسیم بر صفر)
              const donePercent =
                totalCount === 0
                  ? 0
                  : Math.round((doneCount / totalCount) * 100);
              const inProgressPercent =
                totalCount === 0
                  ? 0
                  : Math.round((inProgressCount / totalCount) * 100);

              return (
                <motion.article
                  variants={fadeUpItem}
                  key={project.id}
                  className="border border-neutral-950 p-5 bg-white flex flex-col justify-between gap-5"
                >
                  {/* --- بخش اطلاعات پروژه --- */}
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

                  {/* --- بخش پیشرفت و دکمه‌ی ورود --- */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      {/* متن آمار */}
                      <div className="flex items-center justify-between text-xs text-neutral-700 tabular-nums">
                        <span>
                          انجام‌شده: {doneCount} از {totalCount}
                        </span>
                        <span className="font-bold text-neutral-950">
                          {donePercent}%
                        </span>
                      </div>

                      {/*
                        نوار پیشرفت دوسطحی:
                          - بخش مشکی: تسک‌های انجام‌شده
                          - بخش خاکستری: تسک‌های در حال انجام
                        از aria-valuenow برای دسترسی‌پذیری استفاده شده است.
                      */}
                      <div
                        role="progressbar"
                        aria-valuenow={donePercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`پیشرفت پروژه ${project.title}`}
                        className="h-2.5 w-full border border-neutral-950 bg-neutral-100 flex overflow-hidden"
                      >
                        <div
                          className="h-full bg-neutral-950 transition-[width] duration-200"
                          style={{ width: `${donePercent}%` }}
                        />
                        <div
                          className="h-full bg-neutral-400 transition-[width] duration-200"
                          style={{ width: `${inProgressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* دکمه‌ی ورود به پروژه */}
                    <div className="pt-3 border-t border-neutral-200 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="border border-neutral-950 px-3.5 py-1.5 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
                      >
                        ورود به پروژه
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </section>
    </motion.div>
  );
}
