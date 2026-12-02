import type { DueReminderItem } from "../reminders";

interface ReminderBannerProps {
  reminders: DueReminderItem[];
  onDismissReminder: (reminderKey: string) => void;
  onDismissAll: (reminderKeys: string[]) => void;
  onOpenProject: (projectId: string) => void;
}

function formatDueText(daysDiff: number): string {
  if (daysDiff < 0) {
    return `${Math.abs(daysDiff)} روز از سررسید گذشته`;
  }
  if (daysDiff === 0) {
    return "سررسید امروز";
  }
  if (daysDiff === 1) {
    return "سررسید فردا (۱ روز مانده)";
  }
  return "سررسید تا ۲ روز آینده (۲ روز مانده)";
}

export function ReminderBanner({
  reminders,
  onDismissReminder,
  onDismissAll,
  onOpenProject,
}: ReminderBannerProps) {
  if (reminders.length === 0) return null;

  return (
    <section
      aria-label="یادآوری مهلت انجام تسک‌ها"
      className="mb-6 border border-neutral-950 bg-neutral-50 text-neutral-950 p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <h2 className="text-sm font-bold text-neutral-950">
            یادآوری تسک‌های نزدیک به سررسید یا سررسیدگذشته
          </h2>
          <p className="text-xs text-neutral-600 mt-0.5 tabular-nums">
            معیار نزدیک بودن: سررسید امروز تا ۲ روز آینده ({reminders.length}{" "}
            یادآوری فعال)
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDismissAll(reminders.map((r) => r.key))}
          className="border border-neutral-950 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
        >
          بستن همه یادآوری‌ها
        </button>
      </div>

      <ul className="divide-y divide-neutral-200">
        {reminders.map((item) => (
          <li
            key={item.key}
            className="py-3 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-neutral-950">
                  {item.task.title}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 border tabular-nums ${
                    item.category === "overdue"
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-950 bg-white text-neutral-950"
                  }`}
                >
                  {formatDueText(item.daysDiff)}
                </span>
              </div>
              <div className="text-xs text-neutral-600 flex flex-wrap items-center gap-3">
                <span>پروژه: {item.projectTitle}</span>
                <span>مسئول: {item.assigneeName}</span>
                <span className="tabular-nums" dir="ltr">
                  Due: {item.task.dueDate}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenProject(item.task.projectId)}
                className="border border-neutral-950 bg-white px-3 py-1 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
              >
                مشاهده پروژه
              </button>
              <button
                type="button"
                onClick={() => onDismissReminder(item.key)}
                className="border border-neutral-400 bg-white px-2.5 py-1 text-xs text-neutral-800 hover:border-neutral-950 cursor-pointer"
              >
                بستن
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
