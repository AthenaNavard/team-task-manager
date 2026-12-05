import { useMemo, useState } from "react";
import type {
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from "../types";
import { TaskFormModal, type TaskDraft } from "./TaskFormModal";
import { motion } from "motion/react";
import { staggerContainer, fadeUpItem } from "../motion";
/**
 * گزینه‌های فیلتر «بازه‌ی سررسید».
 */
type DueRangeFilter =
  | "all"
  | "overdue"
  | "today_to_2_days"
  | "next_7_days"
  | "later";

/**
 * props ورودی صفحه‌ی جزئیات پروژه.
 */
interface ProjectDetailPageProps {
  /** پروژه‌ی انتخاب‌شده؛ اگر پیدا نشود null است. */
  project: Project | null;
  /** همه‌ی تسک‌ها (فیلتر بر اساس پروژه در همین کامپوننت انجام می‌شود). */
  tasks: Task[];
  /** اعضای تیم برای نمایش مسئول و انتخاب در فرم. */
  members: TeamMember[];
  /** بازگشت به فهرست پروژه‌ها. */
  onBackToProjects: () => void;
  /** ذخیره‌ی تسک (ساخت یا ویرایش). */
  onSaveTask: (
    projectId: string,
    draft: TaskDraft,
    editingTaskId: string | null,
  ) => { ok: boolean; message: string };
  /** تغییر وضعیت تسک. */
  onChangeTaskStatus: (taskId: string, nextStatus: TaskStatus) => void;
  /** حذف تسک. */
  onDeleteTask: (taskId: string) => void;
}

/**
 * «نقشه‌ی برچسب» اولویت‌ها: کد فنی → متن فارسی.
 * استفاده از Record باعث می‌شود TypeScript مطمئن شود همه‌ی حالت‌ها پوشش داده
 * شده‌اند.
 */
const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "کم",
  medium: "متوسط",
  high: "زیاد",
};

/** «نقشه‌ی برچسب» وضعیت‌ها: کد فنی → متن فارسی. */
const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "برای انجام (To Do)",
  in_progress: "در حال انجام",
  done: "انجام‌شده",
};

/** تاریخ امروز به قالب ISO کوتاه. */
function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * اختلاف روز بین سررسید و امروز (برای فیلتر بازه‌ی زمانی و برچسب عقب‌افتادگی).
 * null یعنی تاریخ خالی یا نامعتبر.
 */
function diffDaysFromToday(dueDate: string): number | null {
  if (!dueDate) return null;
  const todayStr = getTodayIsoDate();
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`);
  if (Number.isNaN(todayMs) || Number.isNaN(dueMs)) return null;
  return Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
}

/**
 * کامپوننت صفحه‌ی جزئیات پروژه.
 */
export function ProjectDetailPage({
  project,
  tasks,
  members,
  onBackToProjects,
  onSaveTask,
  onChangeTaskStatus,
  onDeleteTask,
}: ProjectDetailPageProps) {
  /** state فیلترها؛ "all" یعنی بدون فیلتر. */
  const [searchTitle, setSearchTitle] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>(
    "all",
  );
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dueRangeFilter, setDueRangeFilter] = useState<DueRangeFilter>("all");

  /** state کنترل مودال تسک. */
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  /**
   * تسک‌های همین پروژه.
   * useMemo باعث می‌شود فقط با تغییر tasks یا project دوباره محاسبه شود.
   */
  const projectTasks = useMemo(() => {
    if (!project) return [];
    return tasks.filter((t) => t.projectId === project.id);
  }, [tasks, project]);

  /**
   * اعمال هم‌زمان همه‌ی فیلترها روی تسک‌های پروژه.
   * هر شرطی که برقرار نباشد، تسک حذف می‌شود (منطق AND).
   */
  const filteredTasks = useMemo(() => {
    const query = searchTitle.trim().toLowerCase();

    return projectTasks.filter((task) => {
      // ۱) جست‌وجوی عنوان (بی‌توجه به بزرگی/کوچکی حروف)
      if (query && !task.title.toLowerCase().includes(query)) {
        return false;
      }

      // ۲) فیلتر وضعیت
      if (statusFilter !== "all" && task.status !== statusFilter) {
        return false;
      }

      // ۳) فیلتر اولویت
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }

      // ۴) فیلتر عضو مسئول
      if (assigneeFilter !== "all" && task.assigneeId !== assigneeFilter) {
        return false;
      }

      // ۵) فیلتر بازه‌ی سررسید
      if (dueRangeFilter !== "all") {
        const days = diffDaysFromToday(task.dueDate);
        if (days === null) return false;

        if (
          dueRangeFilter === "overdue" &&
          !(days < 0 && task.status !== "done")
        ) {
          return false;
        }
        if (dueRangeFilter === "today_to_2_days" && !(days >= 0 && days <= 2)) {
          return false;
        }
        if (dueRangeFilter === "next_7_days" && !(days >= 0 && days <= 7)) {
          return false;
        }
        if (dueRangeFilter === "later" && !(days > 7)) {
          return false;
        }
      }

      return true;
    });
  }, [
    projectTasks,
    searchTitle,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    dueRangeFilter,
  ]);

  /** آیا حداقل یک فیلتر فعال است؟ (برای نمایش دکمه‌ی پاک‌کردن) */
  const hasActiveFilter =
    searchTitle.trim().length > 0 ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    assigneeFilter !== "all" ||
    dueRangeFilter !== "all";

  /** بازگرداندن همه‌ی فیلترها به حالت اولیه. */
  function clearAllFilters() {
    setSearchTitle("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setAssigneeFilter("all");
    setDueRangeFilter("all");
  }

  /** نام عضو مسئول را از شناسه پیدا می‌کند (با مقدار پیش‌فرض برای حذف‌شده‌ها). */
  function getMemberName(assigneeId: string): string {
    return members.find((m) => m.id === assigneeId)?.name ?? "نامشخص (حذف‌شده)";
  }

  // حالت خطا: پروژه پیدا نشده است.
  if (!project) {
    return (
      <section className="border border-neutral-950 p-6 space-y-4">
        <h1 className="text-xl font-bold">پروژه موردنظر یافت نشد</h1>
        <p className="text-sm text-neutral-600">
          ممکن است این پروژه حذف شده باشد یا شناسه آن معتبر نباشد.
        </p>
        <button
          type="button"
          onClick={onBackToProjects}
          className="border border-neutral-950 bg-neutral-950 text-white px-4 py-2 text-sm cursor-pointer"
        >
          بازگشت به فهرست پروژه‌ها
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* سربرگ پروژه: عنوان، توضیح، تاریخ و دکمه‌ی افزودن تسک */}
      <div className="border-b border-neutral-950 pb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToProjects}
            className="text-xs underline text-neutral-700 hover:text-neutral-950 mb-1 inline-block cursor-pointer"
          >
            بازگشت به فهرست پروژه‌ها
          </button>
          <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
          <p className="text-sm text-neutral-700 leading-6">
            {project.description || "بدون توضیح"}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums" dir="ltr">
            Created: {project.createdAt}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setIsModalOpen(true);
          }}
          className="border border-neutral-950 bg-neutral-950 text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          افزودن تسک جدید
        </button>
      </div>

      {/* بخش جست‌وجو و فیلتر ترکیبی */}
      <section
        aria-label="جست‌وجو و فیلتر تسک‌ها"
        className="border border-neutral-950 p-4 sm:p-5 bg-neutral-50 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">جست‌وجو و فیلتر تسک‌ها</h2>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="border border-neutral-950 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
            >
              پاک‌کردن همه فیلترها
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="filter-search"
              className="block text-xs font-medium mb-1"
            >
              جست‌وجوی عنوان
            </label>
            <input
              id="filter-search"
              type="text"
              value={searchTitle}
              onChange={(e) => setSearchTitle(e.target.value)}
              placeholder="عبارت عنوان..."
              className="w-full border border-neutral-400 bg-white px-3 py-1.5 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-medium mb-1"
            >
              وضعیت
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | TaskStatus)
              }
              className="w-full border border-neutral-400 bg-white px-3 py-1.5 text-sm focus:border-neutral-950 focus:outline-none"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="todo">برای انجام (To Do)</option>
              <option value="in_progress">در حال انجام</option>
              <option value="done">انجام‌شده</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-priority"
              className="block text-xs font-medium mb-1"
            >
              اولویت
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as "all" | TaskPriority)
              }
              className="w-full border border-neutral-400 bg-white px-3 py-1.5 text-sm focus:border-neutral-950 focus:outline-none"
            >
              <option value="all">همه اولویت‌ها</option>
              <option value="low">کم</option>
              <option value="medium">متوسط</option>
              <option value="high">زیاد</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-assignee"
              className="block text-xs font-medium mb-1"
            >
              عضو مسئول
            </label>
            <select
              id="filter-assignee"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full border border-neutral-400 bg-white px-3 py-1.5 text-sm focus:border-neutral-950 focus:outline-none"
            >
              <option value="all">همه اعضا</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-due"
              className="block text-xs font-medium mb-1"
            >
              بازه زمانی سررسید
            </label>
            <select
              id="filter-due"
              value={dueRangeFilter}
              onChange={(e) =>
                setDueRangeFilter(e.target.value as DueRangeFilter)
              }
              className="w-full border border-neutral-400 bg-white px-3 py-1.5 text-sm focus:border-neutral-950 focus:outline-none"
            >
              <option value="all">همه زمان‌ها</option>
              <option value="overdue">سررسیدگذشته (انجام‌نشده)</option>
              <option value="today_to_2_days">امروز تا ۲ روز آینده</option>
              <option value="next_7_days">تا ۷ روز آینده</option>
              <option value="later">بیش از ۷ روز آینده</option>
            </select>
          </div>
        </div>
      </section>

      {/* فهرست تسک‌های پروژه */}
      <section aria-label="فهرست تسک‌ها" className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <h2 className="font-bold">تسک‌های پروژه</h2>
          <span className="text-neutral-600 tabular-nums">
            نمایش {filteredTasks.length} از {projectTasks.length} تسک
          </span>
        </div>

        {projectTasks.length === 0 ? (
          <div className="border border-neutral-300 p-8 text-center text-sm text-neutral-600">
            هنوز هیچ تسکی برای این پروژه ثبت نشده است. با دکمه «افزودن تسک جدید»
            شروع کنید.
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="border border-neutral-300 p-8 text-center space-y-3">
            <p className="text-sm text-neutral-700">
              هیچ تسکی با ترکیب جست‌وجو و فیلترهای انتخاب‌شده پیدا نشد.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="border border-neutral-950 px-4 py-1.5 text-xs font-medium hover:bg-neutral-950 hover:text-white cursor-pointer"
            >
              پاک‌کردن فیلترها
            </button>
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="border border-neutral-950 divide-y divide-neutral-200 bg-white"
          >
            {filteredTasks.map((task) => {
              const daysLeft = diffDaysFromToday(task.dueDate);
              // برچسب «سررسیدگذشته» فقط برای تسک‌های انجام‌نشده.
              const isOverdueUnfinished =
                daysLeft !== null && daysLeft < 0 && task.status !== "done";

              return (
                <motion.article
                  variants={fadeUpItem}
                  key={task.id}
                  className="p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-neutral-950">
                          {task.title}
                        </h3>
                        <span
                          className={`text-xs px-2 py-0.5 border ${
                            task.priority === "high"
                              ? "border-neutral-950 bg-neutral-950 text-white"
                              : "border-neutral-400 bg-white text-neutral-800"
                          }`}
                        >
                          اولویت: {PRIORITY_LABELS[task.priority]}
                        </span>
                        {isOverdueUnfinished && (
                          <span className="text-xs px-2 py-0.5 border border-neutral-950 bg-neutral-200 text-neutral-950 font-medium">
                            سررسیدگذشته
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p className="text-sm text-neutral-700 leading-6">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setIsModalOpen(true);
                        }}
                        className="border border-neutral-950 px-3 py-1 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="border border-neutral-400 px-3 py-1 text-xs hover:border-neutral-950 hover:bg-neutral-100 transition-colors cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-700">
                    <div className="flex flex-wrap items-center gap-4">
                      <span>پروژه: {project.title}</span>
                      <span>مسئول: {getMemberName(task.assigneeId)}</span>
                      <span className="tabular-nums" dir="ltr">
                        Due: {task.dueDate}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`status-${task.id}`}
                        className="text-xs text-neutral-600"
                      >
                        وضعیت:
                      </label>
                      <select
                        id={`status-${task.id}`}
                        aria-label={`تغییر وضعیت تسک ${task.title}`}
                        value={task.status}
                        onChange={(e) =>
                          onChangeTaskStatus(
                            task.id,
                            e.target.value as TaskStatus,
                          )
                        }
                        className="border border-neutral-950 bg-white px-2.5 py-1 text-xs font-medium focus:outline-none cursor-pointer"
                      >
                        <option value="todo">{STATUS_LABELS.todo}</option>
                        <option value="in_progress">
                          {STATUS_LABELS.in_progress}
                        </option>
                        <option value="done">{STATUS_LABELS.done}</option>
                      </select>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </section>

      {/*
        مودال تسک.
        key باعث می‌شود با باز شدن برای «تسک جدید» یا «تسک دیگر» state داخلی
        مودال از نو ساخته شود و مقدارهای قبلی باقی نماند.
      */}
      <TaskFormModal
        key={
          isModalOpen ? (editingTask?.id ?? "new-task") : "closed-task-modal"
        }
        isOpen={isModalOpen}
        members={members}
        initialTask={editingTask}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(draft, editingTaskId) =>
          onSaveTask(project.id, draft, editingTaskId)
        }
      />
    </div>
  );
}
