import { useEffect, useMemo, useState } from "react";
import {
  getActiveMember,
  getActiveUser,
  loginUser,
  logoutUser,
  registerUser,
} from "./auth";
import { AuthPage } from "./components/AuthPage";
import { ProjectDetailPage } from "./components/ProjectDetailPage";
import { ProjectsPage } from "./components/ProjectsPage";
import { ReminderBanner } from "./components/ReminderBanner";
import type { TaskDraft } from "./components/TaskFormModal";
import { TeamPage } from "./components/TeamPage";
import { buildReminderKey, getActiveReminders } from "./reminders";
import { loadAppData, saveAppData } from "./storage";
import type {
  AppData,
  Project,
  Role,
  Task,
  TaskStatus,
  TeamMember,
} from "./types";

type ActiveSection = "projects" | "team" | "project_detail";

export function App() {
  const [initialLoad] = useState(() => loadAppData());
  const [appData, setAppData] = useState<AppData>(initialLoad.data);
  const [activeSection, setActiveSection] = useState<ActiveSection>("projects");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [bannerMessage, setBannerMessage] = useState<string | null>(
    initialLoad.recoveredFromError
      ? "داده‌های ذخیره‌شده قبلی نامعتبر بودند و مجموعه اولیه سالم بازیابی شد."
      : null,
  );

  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  const activeUser = getActiveUser(appData);
  const activeMember = getActiveMember(appData);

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

  function goToHome() {
    setActiveSection("projects");
    setSelectedProjectId(null);
  }

  function handleLogin(email: string, password: string) {
    const result = loginUser(appData, email, password);
    setAppData(result.data);
    if (result.ok) {
      setBannerMessage(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  function handleRegister(name: string, email: string, password: string) {
    const result = registerUser(appData, name, email, password);
    setAppData(result.data);
    if (result.ok) {
      setBannerMessage(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  function handleLogout() {
    setAppData((prev) => logoutUser(prev));
    setActiveSection("projects");
    setSelectedProjectId(null);
    setBannerMessage("از حساب کاربری خارج شدید.");
  }

  function handleAddMember(name: string, role: Role) {
    if (activeMember?.role !== "admin") {
      return { ok: false, message: "فقط مدیر امکان افزودن عضو تیم را دارد." };
    }

    const cleanName = name.trim();
    const newMember: TeamMember = {
      id: `member-${Date.now()}`,
      name: cleanName,
      role,
    };

    setAppData((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
    setBannerMessage(
      `عضو جدید «${cleanName}» با نقش ${role === "admin" ? "مدیر" : "عضو عادی"} اضافه شد.`,
    );
    return { ok: true, message: "عضو اضافه شد." };
  }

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
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, name: cleanName, role } : m,
      ),
      users: prev.users.map((u) =>
        u.memberId === memberId || u.id === targetMember.userId
          ? { ...u, name: cleanName }
          : u,
      ),
    }));
    setBannerMessage(`اطلاعات عضو «${cleanName}» با موفقیت به‌روزرسانی شد.`);
    return { ok: true, message: "ویرایش انجام شد." };
  }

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

    setAppData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
    }));
    setBannerMessage(`پروژه «${cleanTitle}» ایجاد شد.`);
    return { ok: true, message: "پروژه ساخته شد." };
  }

  function handleOpenProject(projectId: string) {
    setSelectedProjectId(projectId);
    setActiveSection("project_detail");
  }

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

  function handleDismissReminder(reminderKey: string) {
    setAppData((prev) => ({
      ...prev,
      dismissedReminderKeys: prev.dismissedReminderKeys.includes(reminderKey)
        ? prev.dismissedReminderKeys
        : [...prev.dismissedReminderKeys, reminderKey],
    }));
  }

  function handleDismissAllReminders(reminderKeys: string[]) {
    setAppData((prev) => {
      const merged = new Set([...prev.dismissedReminderKeys, ...reminderKeys]);
      return {
        ...prev,
        dismissedReminderKeys: Array.from(merged),
      };
    });
  }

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

  const roleLabel = activeMember?.role === "admin" ? "مدیر" : "عضو عادی";
  const selectedProject =
    appData.projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-neutral-950 bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6 sm:gap-8">
            <button
              type="button"
              onClick={goToHome}
              title="بازگشت به صفحه اصلی پروژه‌ها"
              className="text-lg sm:text-xl font-bold tracking-tight text-neutral-950 hover:opacity-70 transition-opacity cursor-pointer"
            >
              میز کار تیمی
            </button>

            <nav aria-label="ناوبری اصلی" className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToHome}
                className={`px-3.5 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        <ReminderBanner
          reminders={activeReminders}
          onDismissReminder={handleDismissReminder}
          onDismissAll={handleDismissAllReminders}
          onOpenProject={handleOpenProject}
        />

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

        {activeSection === "team" && (
          <TeamPage
            members={appData.members}
            users={appData.users}
            currentMember={activeMember}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
          />
        )}

        {activeSection === "projects" && (
          <ProjectsPage
            projects={appData.projects}
            tasks={appData.tasks}
            onCreateProject={handleCreateProject}
            onOpenProject={handleOpenProject}
          />
        )}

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
