import { useEffect, useState } from "react";
import {
  getActiveMember,
  getActiveUser,
  loginUser,
  logoutUser,
  registerUser,
} from "./auth";
import { AuthPage } from "./components/AuthPage";
import { loadAppData, saveAppData } from "./storage";
import type { AppData } from "./types";

type ActiveSection = "projects" | "team";

function App() {
  const [initialLoad] = useState(() => loadAppData());
  const [appData, setAppData] = useState<AppData>(initialLoad.data);
  const [activeSection, setActiveSection] = useState<ActiveSection>("projects");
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
    setBannerMessage("از حساب کاربری خارج شدید.");
  }

  if (!activeUser) {
    return (
      <AuthPage
        onLogin={handleLogin}
        onRegister={handleRegister}
        statusMessage={bannerMessage}
      />
    );
  }

  const roleLabel = activeMember?.role === "admin" ? "مدیر" : "عضو عادی";
  return (
    <div className="min-h-screen bg-white text-neutral-950 flex flex-col">
      <header className="border-b border-neutral-950 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          {/* right side */}
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold tracking-tight"> میز کار </span>
            <nav aria-label="main navbar" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection("projects")}
                className={`px-3 py-1.5 text-sm border transition-colors cursor-pointer ${activeSection === "projects" ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 bg-white text-neutral-950 hover:border-neutral-950"} `}
              >
                پروژه ها
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("team")}
                className={`px-3 py-1.5 text-sm border transition-colors cursor-pointer ${activeSection === "team" ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 bg-white text-neutral-950 hover:border-neutral-950"} `}
              >
                اعضای تیم
              </button>
            </nav>
          </div>
          {/* left side */}
          <div className="flex items-center gap-3 text-sm">
            <div className="text-left sm:text-right">
              <div className="font-medium text-neutral-950">
                {activeUser.name}
              </div>
              <div className="text-xs text-neutral-600">{roleLabel}</div>
            </div>
            <button
              type="button"
              className="border border-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
              onClick={handleLogout}
            >
              خروج
            </button>
          </div>
        </div>
      </header>
      {/* main */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6 flex items-center justify-between gap-4 border border-neutral-950 bg-neutral-100 px-4 py-3 text-sm ">
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs underline cursor-pointer"
          >
            بستن
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;
