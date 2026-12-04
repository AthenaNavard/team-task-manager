import { type FormEvent, useState } from "react";
import type { Task, TaskPriority, TaskStatus, TeamMember } from "../types";

/**
 * «پیش‌نویس» تسک که فرم به والد تحویل می‌دهد.
 * شناسه و projectId اینجا نیستند، چون والد آن‌ها را تعیین می‌کند.
 */
export interface TaskDraft {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assigneeId: string;
}

/**
 * props ورودی مودال تسک.
 */
interface TaskFormModalProps {
  /** آیا مودال باز است؟ */
  isOpen: boolean;
  /** اعضای تیم برای انتخاب مسئول. */
  members: TeamMember[];
  /** اگر ویرایش است، تسک فعلی؛ اگر ساخت جدید است، null. */
  initialTask: Task | null;
  /** بستن مودال. */
  onClose: () => void;
  /** ذخیره‌ی پیش‌نویس؛ خروجی موفقیت/پیام خطا را می‌دهد. */
  onSave: (
    draft: TaskDraft,
    editingTaskId: string | null,
  ) => { ok: boolean; message: string };
}

/**
 * کامپوننت مودال فرم تسک.
 */
export function TaskFormModal({
  isOpen,
  members,
  initialTask,
  onClose,
  onSave,
}: TaskFormModalProps) {
  /**
   * مقدارهای پیش‌فرض:
   *   - سررسید = امروز
   *   - مسئول = اولین عضو تیم
   */
  const defaultDueDate = new Date().toISOString().slice(0, 10);
  const defaultAssigneeId = members[0]?.id ?? "";

  /** state فیلدهای فرم؛ در حالت ویرایش از تسک فعلی مقدار می‌گیرند. */
  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(
    initialTask?.description ?? "",
  );
  const [priority, setPriority] = useState<TaskPriority>(
    initialTask?.priority ?? "medium",
  );
  const [status, setStatus] = useState<TaskStatus>(
    initialTask?.status ?? "todo",
  );
  const [dueDate, setDueDate] = useState(
    initialTask?.dueDate ?? defaultDueDate,
  );
  const [assigneeId, setAssigneeId] = useState(
    initialTask?.assigneeId ?? defaultAssigneeId,
  );
  const [errorText, setErrorText] = useState<string | null>(null);

  // اگر مودال بسته باشد، هیچ چیزی رندر نمی‌شود.
  if (!isOpen) return null;

  /**
   * پردازش ارسال فرم.
   * قوانین: عنوان حداقل ۲ حرف، سررسید الزامی، مسئول الزامی.
   * در صورت موفقیت، مودال بسته می‌شود.
   */
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorText(null);

    if (title.trim().length < 2) {
      setErrorText("عنوان تسک باید حداقل ۲ حرف باشد.");
      return;
    }

    if (!dueDate) {
      setErrorText("لطفاً مهلت انجام (تاریخ سررسید) را وارد کنید.");
      return;
    }

    if (!assigneeId) {
      setErrorText("لطفاً یک عضو را به‌عنوان مسئول تسک انتخاب کنید.");
      return;
    }

    const result = onSave(
      {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        dueDate,
        assigneeId,
      },
      initialTask ? initialTask.id : null,
    );

    if (!result.ok) {
      setErrorText(result.message);
      return;
    }

    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg border border-neutral-950 bg-white text-neutral-950 p-6 max-h-[90vh] overflow-y-auto">
        {/* سربرگ مودال: عنوان + دکمه‌ی بستن */}
        <div className="border-b border-neutral-200 pb-4 mb-5 flex items-center justify-between gap-3">
          <h2 id="task-modal-title" className="text-lg font-bold">
            {initialTask ? "ویرایش تسک" : "ایجاد تسک جدید"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="border border-neutral-400 px-2.5 py-1 text-xs hover:border-neutral-950 cursor-pointer"
          >
            بستن
          </button>
        </div>

        {errorText && (
          <div
            role="alert"
            className="mb-4 border border-neutral-950 bg-neutral-950 text-white px-3.5 py-2.5 text-sm"
          >
            {errorText}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* عنوان تسک */}
          <div>
            <label
              htmlFor="task-title"
              className="block text-sm font-medium mb-1.5"
            >
              عنوان تسک
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً: پیاده‌سازی فرم ثبت‌نام"
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          {/* توضیح تسک */}
          <div>
            <label
              htmlFor="task-description"
              className="block text-sm font-medium mb-1.5"
            >
              توضیح تسک
            </label>
            <textarea
              id="task-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="جزئیات کوتاه و معیار انجام کار..."
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
            />
          </div>

          {/* اولویت و وضعیت */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-priority"
                className="block text-sm font-medium mb-1.5"
              >
                اولویت
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              >
                <option value="low">کم</option>
                <option value="medium">متوسط</option>
                <option value="high">زیاد</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-status"
                className="block text-sm font-medium mb-1.5"
              >
                وضعیت
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              >
                <option value="todo">برای انجام (To Do)</option>
                <option value="in_progress">در حال انجام</option>
                <option value="done">انجام‌شده</option>
              </select>
            </div>
          </div>

          {/* سررسید و مسئول */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-due-date"
                className="block text-sm font-medium mb-1.5"
              >
                مهلت انجام
              </label>
              <input
                id="task-due-date"
                type="date"
                dir="ltr"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="task-assignee"
                className="block text-sm font-medium mb-1.5"
              >
                عضو مسئول
              </label>
              <select
                id="task-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              >
                {members.length === 0 ? (
                  <option value="">عضوی موجود نیست</option>
                ) : (
                  members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} (
                      {member.role === "admin" ? "مدیر" : "عضو عادی"})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* دکمه‌های انصراف و ثبت */}
          <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="border border-neutral-400 px-4 py-2 text-sm hover:border-neutral-950 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="border border-neutral-950 bg-neutral-950 text-white px-5 py-2 text-sm font-medium hover:bg-neutral-800 cursor-pointer"
            >
              {initialTask ? "ذخیره تغییرات" : "ثبت تسک"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
