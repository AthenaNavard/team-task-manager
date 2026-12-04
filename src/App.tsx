// ============================================================================
// فایل: App.tsx
// نقش: کامپوننت ریشه (Root Component) برنامه‌ی «میز کار تیمی»
// ----------------------------------------------------------------------------
// این فایل قلب برنامه است و مسئولیت‌های زیر را بر عهده دارد:
//   1) بارگذاری اولیه‌ی داده‌ها از حافظه (localStorage) و بازیابی در صورت خطا
//   2) مدیریت وضعیت سراسری (State) شامل: داده‌های برنامه، بخش فعال، پروژه‌ی انتخاب‌شده، پیام بنر
//   3) ذخیره‌ی خودکار داده‌ها هنگام هر تغییر
//   4) احراز هویت (ورود، ثبت‌نام، خروج)
//   5) مدیریت اعضای تیم (افزودن/ویرایش) با کنترل دسترسی مبتنی بر نقش
//   6) مدیریت پروژه‌ها (ایجاد، باز کردن)
//   7) مدیریت تسک‌ها (ایجاد، ویرایش، تغییر وضعیت، حذف)
//   8) مدیریت یادآورها (dismiss تک‌تک یا همه)
//   9) رندر کردن صفحه‌ی مناسب بر اساس وضعیت فعلی
//
// نکته‌ی معماری: این کامپوننت به‌عنوان «Container» عمل می‌کند و منطق
// کسب‌وکار را در خود نگه می‌دارد، در حالی که کامپوننت‌های فرزند (مثل
// ProjectsPage و TeamPage) صرفاً «Presentational» هستند و داده را نمایش می‌دهند.
// ============================================================================

import { useEffect, useMemo, useState } from "react";

// --- لایه‌ی احراز هویت: توابع خالص برای ورود، ثبت‌نام، خروج و دریافت کاربر فعال
import {
  getActiveMember,
  getActiveUser,
  loginUser,
  logoutUser,
  registerUser,
} from "./auth";

// --- کامپوننت‌های صفحه‌ای (Presentational Components)
import { AuthPage } from "./components/AuthPage";
import { ProjectDetailPage } from "./components/ProjectDetailPage";
import { ProjectsPage } from "./components/ProjectsPage";
import { ReminderBanner } from "./components/ReminderBanner";
import type { TaskDraft } from "./components/TaskFormModal";
import { TeamPage } from "./components/TeamPage";

// --- لایه‌ی یادآورها: ساخت کلید یکتا و محاسبه‌ی یادآورهای فعال
import { buildReminderKey, getActiveReminders } from "./reminders";

// --- لایه‌ی ذخیره‌سازی: بارگذاری و ذخیره‌ی داده‌های برنامه
import { loadAppData, saveAppData } from "./storage";

// --- انواع داده‌ای مشترک (Type-only import برای جلوگیری از وابستگی زمان اجرا)
import type {
  AppData,
  Project,
  Role,
  Task,
  TaskStatus,
  TeamMember,
} from "./types";

// ============================================================================
// انواع کمکی (Helper Types)
// ============================================================================

/**
 * بخش‌های فعال برنامه.
 * - projects: صفحه‌ی فهرست پروژه‌ها
 * - team: صفحه‌ی مدیریت اعضای تیم
 * - project_detail: صفحه‌ی جزئیات یک پروژه‌ی خاص
 */
type ActiveSection = "projects" | "team" | "project_detail";

// ============================================================================
// کامپوننت اصلی App
// ============================================================================

export function App() {
  // --------------------------------------------------------------------------
  // ۱) بارگذاری اولیه‌ی داده‌ها (فقط یک بار در طول عمر کامپوننت)
  // --------------------------------------------------------------------------
  // از الگوی «Lazy Initial State» استفاده می‌کنیم: تابع ورودی useState
  // فقط در اولین رندر اجرا می‌شود، نه در هر رندر. این کار از خواندن
  // مکرر localStorage جلوگیری می‌کند.
  //
  // خروجی loadAppData شامل دو فیلد است:
  //   - data: داده‌های معتبر (یا مجموعه‌ی اولیه در صورت خطا)
  //   - recoveredFromError: آیا داده‌ی قبلی نامعتبر بود و بازیابی شد؟
  const [initialLoad] = useState(() => loadAppData());

  // --------------------------------------------------------------------------
  // ۲) وضعیت‌های سراسری (Global State)
  // --------------------------------------------------------------------------

  /** داده‌های اصلی برنامه: کاربران، اعضا، پروژه‌ها، تسک‌ها و کلیدهای یادآور رد‌شده */
  const [appData, setAppData] = useState<AppData>(initialLoad.data);

  /** بخش فعلی که باید رندر شود */
  const [activeSection, setActiveSection] = useState<ActiveSection>("projects");

  /** شناسه‌ی پروژه‌ی انتخاب‌شده برای صفحه‌ی جزئیات (null یعنی هیچ پروژه‌ای انتخاب نشده) */
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );

  /**
   * پیام بنر بالای صفحه (برای اطلاع‌رسانی موفقیت/خطا به کاربر).
   * اگر داده‌ی قبلی نامعتبر بوده، پیام بازیابی به‌صورت پیش‌فرض نمایش داده می‌شود.
   */
  const [bannerMessage, setBannerMessage] = useState<string | null>(
    initialLoad.recoveredFromError
      ? "داده‌های ذخیره‌شده قبلی نامعتبر بودند و مجموعه اولیه سالم بازیابی شد."
      : null,
  );

  // --------------------------------------------------------------------------
  // ۳) ذخیره‌ی خودکار داده‌ها
  // --------------------------------------------------------------------------
  // هر بار که appData تغییر کند، این افکت اجرا شده و داده را در
  // localStorage ذخیره می‌کند. این کار نیاز به دکمه‌ی «ذخیره» را حذف می‌کند.
  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  // --------------------------------------------------------------------------
  // ۴) مقادیر مشتق‌شده (Derived Values)
  // --------------------------------------------------------------------------
  // این مقادیر از روی appData محاسبه می‌شوند و نیازی به State جداگانه ندارند.

  /** کاربری که در حال حاضر وارد شده است (یا undefined اگر کسی وارد نشده باشد) */
  const activeUser = getActiveUser(appData);

  /** عضو تیم متناظر با کاربر فعال (شامل نقش admin/member) */
  const activeMember = getActiveMember(appData);

  /**
   * فهرست یادآورهای فعال (تسک‌های سررسیدشده یا نزدیک به سررسید).
   * از useMemo استفاده می‌کنیم تا فقط زمانی که وابستگی‌ها تغییر کنند
   * دوباره محاسبه شود و از محاسبه‌ی بی‌مورد در هر رندر جلوگیری شود.
   */
  const activeReminders = useMemo(
    () =>
      getActiveReminders(
        appData.tasks,
        appData.projects,
        appData.members,
        appData.dismissedReminderKeys,
      ),
    [
      appData.tasks,
      appData.projects,
      appData.members,
      appData.dismissedReminderKeys,
    ],
  );

  // ==========================================================================
  // ۵) توابع ناوبری (Navigation Helpers)
  // ==========================================================================

  /**
   * بازگشت به صفحه‌ی اصلی (فهرست پروژه‌ها).
   * هم بخش فعال را ریست می‌کند و هم پروژه‌ی انتخاب‌شده را پاک می‌کند
   * تا وضعیت برنامه کاملاً تمیز باشد.
   */
  function goToHome() {
    setActiveSection("projects");
    setSelectedProjectId(null);
  }

  // ==========================================================================
  // ۶) توابع احراز هویت (Authentication Handlers)
  // ==========================================================================

  /**
   * تلاش برای ورود با ایمیل و رمز عبور.
   * نتیجه (موفق یا ناموفق) به AuthPage برگردانده می‌شود تا فرم
   * بتواند پیام خطا/موفقیت را نمایش دهد.
   */
  function handleLogin(email: string, password: string) {
    const result = loginUser(appData, email, password);
    setAppData(result.data);
    // فقط در صورت موفقیت پیام بنر نمایش داده می‌شود
    if (result.ok) {
      setBannerMessage(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  /**
   * تلاش برای ثبت‌نام کاربر جدید.
   * منطق مشابه handleLogin است: به‌روزرسانی داده و بازگرداندن نتیجه.
   */
  function handleRegister(name: string, email: string, password: string) {
    const result = registerUser(appData, name, email, password);
    setAppData(result.data);
    if (result.ok) {
      setBannerMessage(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  /**
   * خروج از حساب کاربری.
   * پس از خروج، کاربر به صفحه‌ی پروژه‌ها هدایت می‌شود و پیام تأیید نمایش داده می‌شود.
   */
  function handleLogout() {
    setAppData((prev) => logoutUser(prev));
    setActiveSection("projects");
    setSelectedProjectId(null);
    setBannerMessage("از حساب کاربری خارج شدید.");
  }

  // ==========================================================================
  // ۷) توابع مدیریت اعضای تیم (Team Member Handlers)
  // ==========================================================================

  /**
   * افزودن عضو جدید به تیم.
   *
   * قوانین دسترسی:
   *   - فقط کاربر با نقش «admin» مجاز به افزودن عضو است.
   *
   * اعتبارسنجی:
   *   - نام با trim() پاک‌سازی می‌شود (حذف فاصله‌های اضافی).
   *   - شناسه با ترکیب "member-" و زمان فعلی تولید می‌شود (یکتایی ساده).
   */
  function handleAddMember(name: string, role: Role) {
    // --- بررسی دسترسی مبتنی بر نقش (Role-Based Access Control)
    if (activeMember?.role !== "admin") {
      return { ok: false, message: "فقط مدیر امکان افزودن عضو تیم را دارد." };
    }

    const cleanName = name.trim();
    const newMember: TeamMember = {
      id: `member-${Date.now()}`,
      name: cleanName,
      role,
    };

    // به‌روزرسانی ایمن وضعیت با استفاده از الگوی functional update
    setAppData((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
    setBannerMessage(
      `عضو جدید «${cleanName}» با نقش ${role === "admin" ? "مدیر" : "عضو عادی"} اضافه شد.`,
    );
    return { ok: true, message: "عضو اضافه شد." };
  }

  /**
   * ویرایش اطلاعات یک عضو تیم (نام و نقش).
   *
   * نکته‌ی مهم: علاوه بر به‌روزرسانی members، باید name را در users نیز
   * همگام کنیم تا اگر کاربری به این عضو متصل است، نامش در صفحه‌ی ورود
   * و هدر نیز به‌روز شود.
   *
   * قوانین دسترسی:
   *   - فقط «admin» مجاز است.
   *
   * اعتبارسنجی:
   *   - وجود عضو بررسی می‌شود.
   */
  function handleUpdateMember(memberId: string, name: string, role: Role) {
    if (activeMember?.role !== "admin") {
      return { ok: false, message: "فقط مدیر امکان ویرایش اعضا را دارد." };
    }

    const cleanName = name.trim();
    const targetMember = appData.members.find((m) => m.id === memberId);
    if (!targetMember) {
      return { ok: false, message: "عضو موردنظر یافت نشد." };
    }

    setAppData((prev) => ({
      ...prev,
      // به‌روزرسانی عضو
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, name: cleanName, role } : m,
      ),
      // همگام‌سازی نام در کاربران متصل به این عضو
      users: prev.users.map((u) =>
        u.memberId === memberId || u.id === targetMember.userId
          ? { ...u, name: cleanName }
          : u,
      ),
    }));
    setBannerMessage(`اطلاعات عضو «${cleanName}» با موفقیت به‌روزرسانی شد.`);
    return { ok: true, message: "ویرایش انجام شد." };
  }

  // ==========================================================================
  // ۸) توابع مدیریت پروژه‌ها (Project Handlers)
  // ==========================================================================

  /**
   * ایجاد پروژه‌ی جدید.
   *
   * اعتبارسنجی اصلی (طول عنوان، وجود تاریخ) در ProjectsPage انجام می‌شود
   * تا خطا نزدیک به فرم نمایش داده شود. اینجا فقط پاک‌سازی و ساخت آبجکت انجام می‌شود.
   */
  function handleCreateProject(
    title: string,
    description: string,
    createdAt: string,
  ) {
    const cleanTitle = title.trim();
    const newProject: Project = {
      id: `project-${Date.now()}`,
      title: cleanTitle,
      description: description.trim(),
      createdAt,
    };

    // پروژه‌ی جدید به ابتدای فهرست اضافه می‌شود تا جدیدترین‌ها اول دیده شوند
    setAppData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
    }));
    setBannerMessage(`پروژه «${cleanTitle}» ایجاد شد.`);
    return { ok: true, message: "پروژه ساخته شد." };
  }

  /**
   * باز کردن صفحه‌ی جزئیات یک پروژه.
   * هم شناسه‌ی پروژه را ذخیره می‌کند و هم بخش فعال را تغییر می‌دهد.
   */
  function handleOpenProject(projectId: string) {
    setSelectedProjectId(projectId);
    setActiveSection("project_detail");
  }

  // ==========================================================================
  // ۹) توابع مدیریت تسک‌ها (Task Handlers)
  // ==========================================================================

  /**
   * ذخیره‌ی تسک (ایجاد جدید یا ویرایش تسک موجود).
   *
   * @param projectId - شناسه‌ی پروژه‌ای که تسک به آن تعلق دارد
   * @param draft - داده‌های فرم تسک (عنوان، توضیح، اولویت، وضعیت، سررسید، مسئول)
   * @param editingTaskId - اگر null باشد تسک جدید ساخته می‌شود، در غیر این صورت ویرایش
   *
   * اعتبارسنجی:
   *   - عضو مسئول باید در فهرست اعضای تیم وجود داشته باشد.
   *
   * نکته‌ی مهم درباره‌ی یادآورها:
   *   - هنگام ویرایش، اگر کلید یادآور قبلی تغییر کرده باشد، آن کلید از فهرست
   *     رد‌شده‌ها حذف می‌شود تا یادآور جدید دوباره قابل نمایش باشد.
   */
  function handleSaveTask(
    projectId: string,
    draft: TaskDraft,
    editingTaskId: string | null,
  ) {
    // --- اعتبارسنجی: وجود عضو مسئول
    const memberExists = appData.members.some((m) => m.id === draft.assigneeId);
    if (!memberExists) {
      return { ok: false, message: "عضو مسئول انتخاب‌شده در تیم وجود ندارد." };
    }

    // --- حالت ویرایش تسک موجود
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
        // اگر کلید یادآور قبلی وجود دارد، آن را از رد‌شده‌ها خارج کن
        // تا کاربر بتواند یادآور به‌روزرسانی‌شده را ببیند.
        dismissedReminderKeys: oldReminderKey
          ? prev.dismissedReminderKeys.filter((k) => k !== oldReminderKey)
          : prev.dismissedReminderKeys,
      }));
      setBannerMessage(`تسک «${draft.title}» ویرایش شد.`);
      return { ok: true, message: "تسک ویرایش شد." };
    }

    // --- حالت ایجاد تسک جدید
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
   * تغییر وضعیت یک تسک (To Do / In Progress / Done).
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
      // نگاشت وضعیت داخلی به برچسب قابل‌نمایش فارسی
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
   * حذف یک تسک.
   *
   * نکته‌ی مهم: علاوه بر حذف تسک، تمام کلیدهای یادآور مرتبط با آن
   * (که با الگوی `${taskId}:` شروع می‌شوند) نیز از فهرست رد‌شده‌ها پاک می‌شوند
   * تا داده‌ی مرده در حافظه باقی نماند.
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

  // ==========================================================================
  // ۱۰) توابع مدیریت یادآورها (Reminder Handlers)
  // ==========================================================================

  /**
   * رد کردن (dismiss) یک یادآور خاص.
   * اگر کلید قبلاً رد شده باشد، از افزودن تکراری جلوگیری می‌شود.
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
   * رد کردن همه‌ی یادآورهای فعال به‌صورت یکجا.
   * از Set برای ادغام و حذف تکراری‌ها استفاده می‌کند تا عملیات O(n) باشد.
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

  // ==========================================================================
  // ۱۱) رندر شرطی: اگر کاربر وارد نشده باشد، فقط صفحه‌ی احراز هویت
  // ==========================================================================
  // این «Early Return» از رندر کردن هدر و محتوای اصلی برای کاربر
  // احراز هویت‌نشده جلوگیری می‌کند و امنیت UI را ساده می‌سازد.
  if (!activeUser) {
    return (
      <AuthPage
        onLogin={handleLogin}
        onRegister={handleRegister}
        statusMessage={bannerMessage}
        onDismissStatus={() => setBannerMessage(null)}
      />
    );
  }

  // ==========================================================================
  // ۱۲) مقادیر مشتق‌شده برای رندر
  // ==========================================================================

  /** برچسب نقش کاربر برای نمایش در هدر */
  const roleLabel = activeMember?.role === "admin" ? "مدیر" : "عضو عادی";

  /** پروژه‌ی انتخاب‌شده (یا null اگر شناسه معتبر نباشد) */
  const selectedProject =
    appData.projects.find((p) => p.id === selectedProjectId) ?? null;

  // ==========================================================================
  // ۱۳) رندر اصلی (Main Render)
  // ==========================================================================
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
      {/* ----------------------------------------------------------------
          هدر چسبان (Sticky Header)
          شامل: لوگو/عنوان، ناوبری اصلی، اطلاعات کاربر و دکمه‌ی خروج
         ---------------------------------------------------------------- */}
      <header className="sticky top-0 z-30 border-b border-neutral-950 bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6 sm:gap-8">
            {/* دکمه‌ی عنوان: کلیک = بازگشت به خانه */}
            <button
              type="button"
              onClick={goToHome}
              title="بازگشت به صفحه اصلی پروژه‌ها"
              className="text-lg sm:text-xl font-bold tracking-tight text-neutral-950 hover:opacity-70 transition-opacity cursor-pointer"
            >
              میز کار تیمی
            </button>

            {/* ناوبری اصلی: پروژه‌ها و اعضای تیم */}
            <nav aria-label="ناوبری اصلی" className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToHome}
                className={`px-3.5 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                  // وقتی در صفحه‌ی پروژه‌ها یا جزئیات پروژه هستیم، دکمه فعال است
                  activeSection === "projects" ||
                  activeSection === "project_detail"
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 bg-white text-neutral-900 hover:border-neutral-950"
                }`}
              >
                پروژه‌ها
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSection("team");
                  setSelectedProjectId(null);
                }}
                className={`px-3.5 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                  activeSection === "team"
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 bg-white text-neutral-900 hover:border-neutral-950"
                }`}
              >
                اعضای تیم
              </button>
            </nav>
          </div>

          {/* اطلاعات کاربر فعال + دکمه‌ی خروج */}
          <div className="flex items-center gap-4 text-sm">
            <div className="border-l border-neutral-200 pl-4 text-left sm:text-right">
              <div className="font-semibold text-neutral-950 leading-snug">
                {activeUser.name}
              </div>
              <div className="text-xs text-neutral-500">{roleLabel}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="border border-neutral-950 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------------
          محتوای اصلی
         ---------------------------------------------------------------- */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {/* بنر یادآورها: در بالای محتوا و همیشه قابل مشاهده */}
        <ReminderBanner
          reminders={activeReminders}
          onDismissReminder={handleDismissReminder}
          onDismissAll={handleDismissAllReminders}
          onOpenProject={handleOpenProject}
        />

        {/* بنر وضعیت سراسری (پیام موفقیت/خطا با دکمه‌ی بستن) */}
        {bannerMessage && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-4 border border-neutral-950 bg-white px-4 py-3 text-sm shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
          >
            <span className="font-medium text-neutral-950">
              {bannerMessage}
            </span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="border border-neutral-300 px-2.5 py-1 text-xs text-neutral-800 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
            >
              بستن
            </button>
          </div>
        )}

        {/* رندر شرطی صفحه‌ها بر اساس بخش فعال */}

        {/* صفحه‌ی اعضای تیم */}
        {activeSection === "team" && (
          <TeamPage
            members={appData.members}
            users={appData.users}
            currentMember={activeMember}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
          />
        )}

        {/* صفحه‌ی فهرست پروژه‌ها */}
        {activeSection === "projects" && (
          <ProjectsPage
            projects={appData.projects}
            tasks={appData.tasks}
            onCreateProject={handleCreateProject}
            onOpenProject={handleOpenProject}
          />
        )}

        {/* صفحه‌ی جزئیات پروژه */}
        {activeSection === "project_detail" && (
          <ProjectDetailPage
            project={selectedProject}
            tasks={appData.tasks}
            members={appData.members}
            onBackToProjects={goToHome}
            onSaveTask={handleSaveTask}
            onChangeTaskStatus={handleChangeTaskStatus}
            onDeleteTask={handleDeleteTask}
          />
        )}
      </main>
    </div>
  );
}

export default App;
