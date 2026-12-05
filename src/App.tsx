//============================================================================
// فایل: App.tsx
// نقش: کامپوننت ریشه (Root Component) برنامه‌ی «میز کار تیمی»
// ----------------------------------------------------------------------------
//   1) بارگذاری اولیه‌ی داده‌ها (Lazy Initial State)
//   2) نگه‌داری State سراسری (appData + bannerMessage)
//   3) ذخیره‌ی خودکار در localStorage
//   4) فراهم کردن AppDataContext
//   5) مسیریابی (Routing) و محافظت از مسیرها
//   6) رندر پوسته‌ی اصلی (هدر + main)
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

// --- Context سراسری
import {
  AppDataContext,
  useAppDataContext,
  type AppDataContextValue,
} from "./context/AppDataContext";

// --- هوک‌های کسب‌وکار (تفکیک‌شده)
import { useAuthActions } from "./hooks/useAuthActions";
import { useMemberActions } from "./hooks/useMemberActions";
import { useProjectActions } from "./hooks/useProjectActions";
import { useReminderActions } from "./hooks/useReminderActions";
import { useTaskActions } from "./hooks/useTaskActions";

// --- لایه‌ی احراز هویت (فقط توابع مشتق‌شده)
import { getActiveMember, getActiveUser } from "./auth";

// --- کامپوننت‌های صفحه‌ای
import { AuthPage } from "./components/AuthPage";
import { ProjectDetailPage } from "./components/ProjectDetailPage";
import { ProjectsPage } from "./components/ProjectsPage";
import { ReminderBanner } from "./components/ReminderBanner";
import type { TaskDraft } from "./components/TaskFormModal";
import { TeamPage } from "./components/TeamPage";

// --- لایه‌ی یادآورها
import { getActiveReminders } from "./reminders";

// --- لایه‌ی ذخیره‌سازی
import { loadAppData, saveAppData } from "./storage";

// --- انواع داده‌ای
import type { AppData, Task, TaskStatus, TeamMember } from "./types";

// ============================================================================
// کامپوننت WorkspaceApp (Container اصلی)
// ============================================================================

function WorkspaceApp() {
  const navigate = useNavigate();
  // بخش فعال از URL مشتق می‌شود، نه از State (رفع اشکال ۱)
  const location = useLocation();

  // ۱) بارگذاری اولیه (یک بار در طول عمر کامپوننت)
  const [initialLoad] = useState(() => loadAppData());

  // ۲) State سراسری
  const [appData, setAppData] = useState<AppData>(initialLoad.data);
  const [bannerMessage, setBannerMessage] = useState<string | null>(
    initialLoad.recoveredFromError
      ? "داده‌های ذخیره‌شده قبلی نامعتبر بودند و مجموعه اولیه سالم بازیابی شد."
      : null,
  );

  // ۳) ذخیره‌ی خودکار
  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  // ۴) مقدار Context (با useMemo برای جلوگیری از ساخت مجدد)
  const contextValue = useMemo<AppDataContextValue>(
    () => ({ appData, setAppData, setBannerMessage }),
    [appData],
  );

  // ۵) هایلایت ناوبری بر اساس مسیر فعلی
  const isProjectsActive =
    location.pathname === "/" ||
    location.pathname.startsWith("/project-detail");
  const isTeamActive = location.pathname === "/team";

  // ۶) مقادیر مشتق‌شده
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

  // ۷) اگر کاربر وارد نشده، فقط صفحه‌ی احراز هویت را رندر کن
  if (!activeUser) {
    return (
      <AuthPageWrapper
        statusMessage={bannerMessage}
        onDismissStatus={() => setBannerMessage(null)}
      />
    );
  }

  // ۸) رندر پوسته‌ی اصلی داخل Provider
  return (
    <AppDataContext.Provider value={contextValue}>
      <WorkspaceShell
        activeUser={activeUser}
        activeMember={activeMember}
        activeReminders={activeReminders}
        bannerMessage={bannerMessage}
        onDismissBanner={() => setBannerMessage(null)}
        isProjectsActive={isProjectsActive}
        isTeamActive={isTeamActive}
        onGoToProjects={() => navigate("/")}
        onGoToTeam={() => navigate("/team")}
      />
    </AppDataContext.Provider>
  );
}

// ============================================================================
// AuthPageWrapper: Provider موقت برای صفحه‌ی احراز هویت
// ----------------------------------------------------------------------------

function AuthPageWrapper({
  statusMessage,
  onDismissStatus,
}: {
  statusMessage: string | null;
  onDismissStatus: () => void;
}) {
  const [appData, setAppData] = useState<AppData>(() => loadAppData().data);
  const [bannerMessage, setBannerMessage] = useState<string | null>(
    statusMessage,
  );

  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  const contextValue = useMemo<AppDataContextValue>(
    () => ({ appData, setAppData, setBannerMessage }),
    [appData],
  );

  return (
    <AppDataContext.Provider value={contextValue}>
      <AuthPageWithActions
        statusMessage={bannerMessage}
        onDismissStatus={() => {
          setBannerMessage(null);
          onDismissStatus();
        }}
      />
    </AppDataContext.Provider>
  );
}

function AuthPageWithActions({
  statusMessage,
  onDismissStatus,
}: {
  statusMessage: string | null;
  onDismissStatus: () => void;
}) {
  const { handleLogin, handleRegister } = useAuthActions();
  return (
    <AuthPage
      onLogin={handleLogin}
      onRegister={handleRegister}
      statusMessage={statusMessage}
      onDismissStatus={onDismissStatus}
    />
  );
}

// ============================================================================
// ProtectedRoute: محافظ مسیرها
// ============================================================================

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { appData } = useAppDataContext();
  const activeUser = getActiveUser(appData);
  if (!activeUser) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

// ============================================================================
// WorkspaceShell: پوسته‌ی اصلی (هدر + main + Routes)
// ----------------------------------------------------------------------------

interface WorkspaceShellProps {
  activeUser: NonNullable<ReturnType<typeof getActiveUser>>;
  activeMember: ReturnType<typeof getActiveMember>;
  activeReminders: ReturnType<typeof getActiveReminders>;
  bannerMessage: string | null;
  onDismissBanner: () => void;
  isProjectsActive: boolean;
  isTeamActive: boolean;
  onGoToProjects: () => void;
  onGoToTeam: () => void;
}

function WorkspaceShell({
  activeUser,
  activeMember,
  activeReminders,
  bannerMessage,
  onDismissBanner,
  isProjectsActive,
  isTeamActive,
  onGoToProjects,
  onGoToTeam,
}: WorkspaceShellProps) {
  // --- فراخوانی هوک‌های کسب‌وکار (همه به Context دسترسی دارند)
  const { handleLogout } = useAuthActions();
  const { handleAddMember, handleUpdateMember } = useMemberActions();
  const { handleCreateProject, handleOpenProject } = useProjectActions();
  const { handleSaveTask, handleChangeTaskStatus, handleDeleteTask } =
    useTaskActions();
  const { handleDismissReminder, handleDismissAllReminders } =
    useReminderActions();

  const { appData } = useAppDataContext();

  const roleLabel = activeMember?.role === "admin" ? "مدیر" : "عضو عادی";

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
      {/* هدر چسبان (Sticky Header) */}
      <header className="sticky top-0 z-30 border-b border-neutral-950 bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6 sm:gap-8">
            <button
              type="button"
              onClick={onGoToProjects}
              title="بازگشت به صفحه اصلی پروژه‌ها"
              className="text-lg sm:text-xl font-bold tracking-tight text-neutral-950 hover:opacity-70 transition-opacity cursor-pointer"
            >
              میز کار تیمی
            </button>

            <nav aria-label="ناوبری اصلی" className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoToProjects}
                className={`px-3.5 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                  isProjectsActive
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 bg-white text-neutral-900 hover:border-neutral-950"
                }`}
              >
                پروژه‌ها
              </button>
              <button
                type="button"
                onClick={onGoToTeam}
                className={`px-3.5 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                  isTeamActive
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

      {/*  محتوای اصلی*/}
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
              onClick={onDismissBanner}
              className="border border-neutral-300 px-2.5 py-1 text-xs text-neutral-800 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
            >
              بستن
            </button>
          </div>
        )}

        {/* مسیریابی (Routing) */}
        <Routes>
          <Route
            path="/team"
            element={
              <ProtectedRoute>
                <TeamPage
                  members={appData.members}
                  users={appData.users}
                  currentMember={activeMember}
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <ProjectsPage
                  projects={appData.projects}
                  tasks={appData.tasks}
                  onCreateProject={handleCreateProject}
                  onOpenProject={handleOpenProject}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/project-detail/:projectId"
            element={
              <ProtectedRoute>
                <ProjectDetailRouteWrapper
                  tasks={appData.tasks}
                  members={appData.members}
                  onBackToProjects={onGoToProjects}
                  onSaveTask={handleSaveTask}
                  onChangeTaskStatus={handleChangeTaskStatus}
                  onDeleteTask={handleDeleteTask}
                />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

// ============================================================================
// ProjectDetailRouteWrapper: خواندن projectId از URL
// ----------------------------------------------------------------------------

interface ProjectDetailRouteWrapperProps {
  tasks: Task[];
  members: TeamMember[];
  onBackToProjects: () => void;
  onSaveTask: (
    projectId: string,
    draft: TaskDraft,
    editingTaskId: string | null,
  ) => { ok: boolean; message: string };
  onChangeTaskStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

function ProjectDetailRouteWrapper({
  tasks,
  members,
  onBackToProjects,
  onSaveTask,
  onChangeTaskStatus,
  onDeleteTask,
}: ProjectDetailRouteWrapperProps) {
  const { projectId } = useParams<{ projectId: string }>();
  const { appData } = useAppDataContext();

  const project = appData.projects.find((p) => p.id === projectId) ?? null;

  if (!project) {
    return <Navigate to="/" replace />;
  }

  return (
    <ProjectDetailPage
      project={project}
      tasks={tasks}
      members={members}
      onBackToProjects={onBackToProjects}
      onSaveTask={onSaveTask}
      onChangeTaskStatus={onChangeTaskStatus}
      onDeleteTask={onDeleteTask}
    />
  );
}

// ============================================================================
// کامپوننت App (پوسته‌ی مسیریابی)
// ============================================================================

export function App() {
  return (
    <BrowserRouter>
      <WorkspaceApp />
    </BrowserRouter>
  );
}

export default App;
