// ============================================================================
// فایل: hooks/useTaskActions.ts
// نقش: هوک مدیریت تسک‌ها (ذخیره، تغییر وضعیت، حذف)
// ----------------------------------------------------------------------------
// منطق یادآورها (پاک‌سازی کلیدهای رد‌شده هنگام ویرایش/حذف تسک) نیز
// اینجا متمرکز است تا با تغییر تسک همیشه همگام بماند.
// ============================================================================

import type { TaskDraft } from "../components/TaskFormModal";
import { useAppDataContext } from "../context/AppDataContext";
import { buildReminderKey } from "../reminders";
import type { Task, TaskStatus } from "../types";

export function useTaskActions() {
  const { appData, setAppData, setBannerMessage } = useAppDataContext();

  /**
   * ذخیره‌ی تسک (ایجاد یا ویرایش).
   *
   * @param projectId شناسه‌ی پروژه
   * @param draft داده‌های فرم تسک
   * @param editingTaskId اگر null باشد ایجاد، در غیر این صورت ویرایش
   *
   * اعتبارسنجی: عضو مسئول باید در تیم وجود داشته باشد.
   *
   * نکته‌ی یادآور: هنگام ویرایش، کلید یادآور قبلی از فهرست رد‌شده‌ها
   * حذف می‌شود تا یادآور به‌روزرسانی‌شده دوباره قابل نمایش باشد.
   */
  function handleSaveTask(
    projectId: string,
    draft: TaskDraft,
    editingTaskId: string | null,
  ) {
    const memberExists = appData.members.some((m) => m.id === draft.assigneeId);
    if (!memberExists) {
      return { ok: false, message: "عضو مسئول انتخاب‌شده در تیم وجود ندارد." };
    }

    if (editingTaskId) {
      const previousTask = appData.tasks.find((t) => t.id === editingTaskId);
      const oldReminderKey = previousTask
        ? buildReminderKey(previousTask)
        : null;

      setAppData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === editingTaskId
            ? {
                ...t,
                title: draft.title,
                description: draft.description,
                priority: draft.priority,
                status: draft.status,
                dueDate: draft.dueDate,
                assigneeId: draft.assigneeId,
              }
            : t,
        ),
        dismissedReminderKeys: oldReminderKey
          ? prev.dismissedReminderKeys.filter((k) => k !== oldReminderKey)
          : prev.dismissedReminderKeys,
      }));
      setBannerMessage(`تسک «${draft.title}» ویرایش شد.`);
      return { ok: true, message: "تسک ویرایش شد." };
    }

    const newTask: Task = {
      id: `task-${Date.now()}`,
      projectId,
      title: draft.title,
      description: draft.description,
      priority: draft.priority,
      status: draft.status,
      dueDate: draft.dueDate,
      assigneeId: draft.assigneeId,
    };

    setAppData((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    setBannerMessage(`تسک جدید «${draft.title}» اضافه شد.`);
    return { ok: true, message: "تسک اضافه شد." };
  }

  /**
   * تغییر وضعیت تسک (todo / in_progress / done).
   * پس از تغییر، پیام مناسب با برچسب فارسی نمایش داده می‌شود.
   */
  function handleChangeTaskStatus(taskId: string, nextStatus: TaskStatus) {
    const target = appData.tasks.find((t) => t.id === taskId);
    setAppData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus } : t,
      ),
    }));
    if (target) {
      const label =
        nextStatus === "todo"
          ? "برای انجام (To Do)"
          : nextStatus === "in_progress"
            ? "در حال انجام"
            : "انجام‌شده";
      setBannerMessage(`وضعیت تسک «${target.title}» به «${label}» تغییر کرد.`);
    }
  }

  /**
   * حذف تسک + پاک‌سازی کلیدهای یادآور مرتبط (الگوی `${taskId}:`).
   */
  function handleDeleteTask(taskId: string) {
    const target = appData.tasks.find((t) => t.id === taskId);
    setAppData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      dismissedReminderKeys: prev.dismissedReminderKeys.filter(
        (k) => !k.startsWith(`${taskId}:`),
      ),
    }));
    if (target) {
      setBannerMessage(`تسک «${target.title}» حذف شد.`);
    }
  }

  return { handleSaveTask, handleChangeTaskStatus, handleDeleteTask };
}
