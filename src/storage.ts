import { AppData, Project, Role, Task, TeamMember, UserAccount } from "./types";
// گام ۱: آماده‌سازی اولیه و تعریف کلید صندوقچه
const STORAGE_KEY = "team_task_manager_v1";
// گام ۲: ساخت دیتای پیش‌فرض
// داده‌های اولیه فقط زمانی ساخته می‌شوند که localStorage خالی یا نامعتبر باشد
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
//گام ۳ :تمیزکننده‌های داده (Sanitize Functions)
// چک می‌کنه نقش کاربر حتماً یا admin باشه یا member
function isValidRole(value: unknown): value is Role {
  return value === "admin" || value === "member";
}
// اعضای تیم رو دونه‌دونه چک می‌کنه؛ فیلدهاش رو می‌سنجه و اگر نامعتبر باشن حذفشون می‌کنه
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

// حساب‌های کاربری رو می‌خونه، ایمیل‌ها رو کوچک و پاکسازی می‌کنه (trim و toLowerCase)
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
// پروژه‌ها و تسک‌ها رو فیلتر می‌کنن تا مطمئن بشن عنوان، توضیحات، وضعیت‌ها (todo, in_progress, done) و اولویت‌ها دقیقا همون چیزایی هستن که برنامه انتظار داره.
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
// پروژه‌ها و تسک‌ها رو فیلتر می‌کنن تا مطمئن بشن عنوان، توضیحات، وضعیت‌ها (todo, in_progress, done) و اولویت‌ها دقیقا همون چیزایی هستن که برنامه انتظار داره.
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

// اگر localStorage خالی باشد یا JSON خراب باشد، با خیال راحت به داده‌های اولیه بازمی‌گردیم
// گام ۴: خواندن امن و هوشمند اطلاعات (loadAppData)
export function loadAppData(): { data: AppData; recoveredFromError: boolean } {
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: false };
    }

    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object") {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: true };
    }

    const record = parsed as Record<string, unknown>;
    const users = sanitizeUsers(record.users);
    const members = sanitizeMembers(record.members);
    const projects = sanitizeProjects(record.projects);
    const tasks = sanitizeTasks(record.tasks);
    const currentUserId =
      typeof record.currentUserId === "string" &&
      users.some((u) => u.id === record.currentUserId)
        ? record.currentUserId
        : null;
    const dismissedReminderKeys = Array.isArray(record.dismissedReminderKeys)
      ? record.dismissedReminderKeys.filter(
          (k): k is string => typeof k === "string",
        )
      : [];

    // اگر ساختار اصلی ناقص باشد، مجموعه اولیه بازیابی می‌شود
    if (users.length === 0 || members.length === 0) {
      const seed = createSeedData();
      saveAppData(seed);
      return { data: seed, recoveredFromError: true };
    }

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
    const seed = createSeedData();
    saveAppData(seed);
    return { data: seed, recoveredFromError: true };
  }
}
// گام ۵: ذخیره‌سازی مطمئن (saveAppData)
export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // در صورت پر بودن یا محدودیت مرورگر، برنامه کرش نمی‌کند
  }
}
