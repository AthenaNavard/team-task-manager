import type {
  AppData,
  Project,
  Role,
  Task,
  TeamMember,
  UserAccount,
} from "./types";

const STORAGE_KEY = "team_task_manager_v1";

/**
 * ساخت «داده‌ی نمونه‌ی اولیه» برای اولین اجرای برنامه.
 * شامل یک مدیر نمونه، یک عضو، یک پروژه و یک تسک است تا کاربر
 * بلافاصله چیزی برای دیدن داشته باشد.
 */
export function createSeedData(): AppData {
  const adminMember: TeamMember = {
    id: "member-1",
    name: "سارا راد",
    role: "admin",
    userId: "user-1",
  };

  const devMember: TeamMember = {
    id: "member-2",
    name: "امیر کاظمی",
    role: "member",
  };

  const defaultUser: UserAccount = {
    id: "user-1",
    name: "سارا راد",
    email: "sara@example.com",
    password: "123456",
    memberId: "member-1",
  };

  const sampleProject: Project = {
    id: "project-1",
    title: "طراحی سامانه داخلی تیم",
    description: "پیاده‌سازی بخش‌های اصلی و هماهنگی روند تحویل وظایف هفتگی",
    createdAt: new Date().toISOString().slice(0, 10),
  };

  const today = new Date().toISOString().slice(0, 10);
  const sampleTasks: Task[] = [
    {
      id: "task-1",
      projectId: "project-1",
      title: "تنظیم ساختار اولیه داشبورد",
      description: "آماده‌سازی چیدمان صفحات و فرم‌های پایه",
      priority: "high",
      status: "in_progress",
      dueDate: today,
      assigneeId: "member-1",
    },
  ];

  return {
    users: [defaultUser],
    members: [adminMember, devMember],
    projects: [sampleProject],
    tasks: sampleTasks,
    currentUserId: null,
    dismissedReminderKeys: [],
  };
}
/**
 * بررسی می‌کند که یک مقدار نامشخص، نقش معتبر تیم باشد یا نه.
 * (Type Guard: بعد از این تابع، TypeScript نوع را Role می‌داند.)
 */
function isValidRole(value: unknown): value is Role {
  return value === "admin" || value === "member";
}
/**
 * پاک‌سازی فهرست اعضای تیم خوانده‌شده از localStorage.
 * هر ردیف نامعتبر (بدون شناسه/نام/نقش صحیح) حذف می‌شود تا
 * داده‌ی خراب وارد state برنامه نشود.
 */
function sanitizeMembers(raw: unknown): TeamMember[] {
  if (!Array.isArray(raw)) return [];
  const result: TeamMember[] = [];

  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      isValidRole(item.role)
    ) {
      result.push({
        id: item.id,
        name: item.name.trim(),
        role: item.role,
        userId: typeof item.userId === "string" ? item.userId : undefined,
      });
    }
  }
  return result;
}
/**
 * پاک‌سازی فهرست حساب‌های کاربری.
 * ایمیل همیشه به حروف کوچک تبدیل می‌شود تا مقایسه‌ی ورود دقیق باشد.
 */
function sanitizeUsers(raw: unknown): UserAccount[] {
  if (!Array.isArray(raw)) return [];
  const result: UserAccount[] = [];

  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.email === "string" &&
      typeof item.password === "string" &&
      typeof item.memberId === "string"
    ) {
      result.push({
        id: item.id,
        name: item.name.trim(),
        email: item.email.trim().toLowerCase(),
        password: item.password,
        memberId: item.memberId,
      });
    }
  }
  return result;
}
/**
 * پاک‌سازی فهرست پروژه‌ها.
 * فقط آبجکت‌هایی که همه‌ی فیلدهای لازم را دارند نگه داشته می‌شوند.
 */
function sanitizeProjects(raw: unknown): Project[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Project =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        typeof item.createdAt === "string",
    )
    .map((item) => ({
      id: item.id,
      title: item.title.trim(),
      description: item.description.trim(),
      createdAt: item.createdAt,
    }));
}
/**
 * پاک‌سازی فهرست تسک‌ها.
 * علاوه بر نوع فیلدها، مقدار اولویت و وضعیت هم باید در مجموعه‌ی مجاز باشد.
 */
function sanitizeTasks(raw: unknown): Task[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is Task =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.projectId === "string" &&
      typeof item.title === "string" &&
      typeof item.description === "string" &&
      (item.priority === "low" ||
        item.priority === "medium" ||
        item.priority === "high") &&
      (item.status === "todo" ||
        item.status === "in_progress" ||
        item.status === "done") &&
      typeof item.dueDate === "string" &&
      typeof item.assigneeId === "string",
  );
}
/**
 * خواندن داده‌ی برنامه از localStorage.
 *
 * سناریوها:
 *   ۱) داده‌ای وجود ندارد  → داده‌ی نمونه ساخته و ذخیره می‌شود.
 *   ۲) داده خراب/نامعتبر است → داده‌ی نمونه جایگزین می‌شود و
 *      recoveredFromError = true برمی‌گردد تا به کاربر اطلاع داده شود.
 *   ۳) داده سالم است        → پاک‌سازی‌شده برگردانده می‌شود.
 *
 * currentUserId فقط وقتی پذیرفته می‌شود که کاربرش واقعاً وجود داشته باشد.
 */
export function loadAppData(): { data: AppData; recoveredFromError: boolean } {
  try {
    // ۱. خواندن متن خام از حافظه محلی
    const rawText = window.localStorage.getItem(STORAGE_KEY);

    // سناریو الف: بار اول اجرای برنامه (هنوز هیچ کلیدی ساخته نشده است)
    if (!rawText) {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: false };
    }

    // سناریو ب: تبدیل متن به شیء؛ اگر JSON خراب باشد، پرش به بلوک catch رخ می‌دهد
    const parsed: unknown = JSON.parse(rawText);

    // اعتبارسنجی اولیه: خروجی JSON باید حتماً یک شیء معتبر باشد (نه عدد، بولین یا null)
    if (!parsed || typeof parsed !== "object") {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: true };
    }

    // کست ایمن به شیء کلید-مقداری جهت دسترسی به خصوصیات
    const record = parsed as Record<string, unknown>;

    // ۲. فیلتر و ضدعفونی کردن تک‌تک جداول داده
    const users = sanitizeUsers(record.users);
    const members = sanitizeMembers(record.members);
    const projects = sanitizeProjects(record.projects);
    const tasks = sanitizeTasks(record.tasks);

    // ۳. بررسی سلامت کاربر واردشده (بررسی رابطه کلید خارجی):
    // کاربر واردشده باید رشته باشد و شناسه‌اش واقعاً در جدول کاربران موجود باشد، در غیر این صورت null
    const currentUserId =
      typeof record.currentUserId === "string" &&
      users.some((u) => u.id === record.currentUserId)
        ? record.currentUserId
        : null;

    // ۴. تصفیه کلیدهای یادآور؛ اطمینان از اینکه خروجی حتماً آرایه‌ای از رشته‌هاست
    const dismissedReminderKeys = Array.isArray(record.dismissedReminderKeys)
      ? record.dismissedReminderKeys.filter(
          (k): k is string => typeof k === "string",
        )
      : [];

    // ۵. بررسی حیاتی: برنامه بدون کاربر یا عضو تیم قابل اجرا نیست؛ داده آسیب‌دیده تلقی می‌شود
    if (users.length === 0 || members.length === 0) {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: true };
    }

    // سناریو ج: داده کاملاً سالم و پاکسازی‌شده است
    return {
      data: {
        users,
        members,
        projects,
        tasks,
        currentUserId,
        dismissedReminderKeys,
      },
      recoveredFromError: false,
    };
  } catch {
    // سناریو د: خطای غیرمنتظره در تجزیه JSON یا خطاهای سیستمی؛ بازنشانی ایمن به داده اولیه
    const seed = createSeedData();
    saveAppData(seed);
    return { data: seed, recoveredFromError: true };
  }
}

/**
 * ذخیره‌ی کل داده‌ی برنامه در localStorage.
 * خطای احتمالی (مثلاً محدودیت حجم یا حالت خصوصی مرورگر) بی‌صدا نادیده
 * گرفته می‌شود تا تجربه‌ی کاربر قطع نشود.
 */
export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // در صورت محدودیت مرورگر، خطای runtime ایجاد نمی‌شود.
  }
}
