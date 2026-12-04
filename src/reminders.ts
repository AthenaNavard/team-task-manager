import type { Project, Task, TeamMember } from "./types";

export interface DueReminderItem {
  key: string; // شناسه یکتا برای جلوگیری از نمایش تکراری پس از بستن
  task: Task;
  projectTitle: string;
  assigneeName: string;
  daysDiff: number; // 0 = امروز، 1 = فردا، 2 = پس‌فردا، منفی = سررسیدگذشته
  category: "due_soon" | "overdue";
}

/**
 * تاریخ امروز به قالب ISO کوتاه (YYYY-MM-DD).
 * از toISOString استفاده می‌کنیم تا خروجی مستقل از منطقه‌ی زمانی محلی و
 * قابل مقایسه‌ی رشته‌ای باشد.
 */
export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

// محاسبه اختلاف روز تقویمی بین تاریخ سررسید و امروز
export function getDaysDifferenceFromToday(dueDate: string): number | null {
  if (!dueDate) return null;
  const todayStr = getTodayIsoDate();
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`);
  if (Number.isNaN(todayMs) || Number.isNaN(dueMs)) return null;
  return Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function buildReminderKey(task: Task): string {
  return `${task.id}:${task.dueDate}`;
}
/**
 * تولید فهرست یادآورهای فعال.
 *
 * ورودی‌ها:
 *   tasks        : همه‌ی تسک‌ها
 *   projects     : برای پیدا کردن عنوان پروژه
 *   members      : برای پیدا کردن نام مسئول
 *   dismissedKeys: کلید یادآورهایی که کاربر قبلاً بسته است
 *
 * خروجی مرتب‌شده است: ابتدا عقب‌افتاده‌ترین‌ها (daysDiff کوچک‌تر/منفی‌تر).
 */
// معیار «نزدیک به سررسید»: تسک‌های انجام‌نشده با سررسید امروز یا تا ۲ روز آینده (0 تا 2 روز)
// همچنین تسک‌های انجام‌نشده سررسیدگذشته نیز به تفکیک شناسایی می‌شوند
export function getActiveReminders(
  tasks: Task[],
  projects: Project[],
  members: TeamMember[],
  dismissedKeys: string[],
): DueReminderItem[] {
  const dismissedSet = new Set(dismissedKeys);
  const projectMap = new Map(projects.map((p) => [p.id, p.title]));
  const memberMap = new Map(members.map((m) => [m.id, m.name]));

  const reminders: DueReminderItem[] = [];

  for (const task of tasks) {
    if (task.status === "done") continue;

    const daysDiff = getDaysDifferenceFromToday(task.dueDate);
    if (daysDiff === null) continue;

    const isDueSoon = daysDiff >= 0 && daysDiff <= 2;
    const isOverdue = daysDiff < 0;

    if (!isDueSoon && !isOverdue) continue;

    const key = buildReminderKey(task);
    if (dismissedSet.has(key)) continue;

    reminders.push({
      key,
      task,
      projectTitle: projectMap.get(task.projectId) ?? "پروژه نامشخص",
      assigneeName: memberMap.get(task.assigneeId) ?? "نامشخص",
      daysDiff,
      category: isOverdue ? "overdue" : "due_soon",
    });
  }

  // اولویت نمایش: ابتدا سررسیدگذشته‌ها و نزدیک‌ترین سررسیدها
  reminders.sort((a, b) => a.daysDiff - b.daysDiff);
  return reminders;
}
