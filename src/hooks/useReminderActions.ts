// ============================================================================
// فایل: hooks/useReminderActions.ts
// نقش: هوک مدیریت یادآورها (رد کردن تک‌تک یا همه)
// ============================================================================

import { useAppDataContext } from "../context/AppDataContext";

export function useReminderActions() {
  const { setAppData } = useAppDataContext();

  /**
   * رد کردن یک یادآور. اگر قبلاً رد شده باشد، از افزودن تکراری
   * جلوگیری می‌شود.
   */
  function handleDismissReminder(reminderKey: string) {
    setAppData((prev) => ({
      ...prev,
      dismissedReminderKeys: prev.dismissedReminderKeys.includes(reminderKey)
        ? prev.dismissedReminderKeys
        : [...prev.dismissedReminderKeys, reminderKey],
    }));
  }

  /**
   * رد کردن همه‌ی یادآورهای فعال.
   * از Set برای ادغام و حذف تکراری‌ها استفاده می‌شود (O(n)).
   */
  function handleDismissAllReminders(reminderKeys: string[]) {
    setAppData((prev) => {
      const merged = new Set([...prev.dismissedReminderKeys, ...reminderKeys]);
      return {
        ...prev,
        dismissedReminderKeys: Array.from(merged),
      };
    });
  }

  return { handleDismissReminder, handleDismissAllReminders };
}
