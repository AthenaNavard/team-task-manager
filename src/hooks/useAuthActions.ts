// ============================================================================
// فایل: hooks/useAuthActions.ts
// نقش: هوک احراز هویت (ورود، ثبت‌نام، خروج)
// ----------------------------------------------------------------------------
// این هوک منطق احراز هویت را از App.tsx جدا می‌کند. برای ناوبری پس از
// خروج از useNavigate استفاده می‌کند، پس باید داخل BrowserRouter
// فراخوانی شود.
// ============================================================================

import { useNavigate } from "react-router-dom";
import { loginUser, logoutUser, registerUser } from "../auth";
import { useAppDataContext } from "../context/AppDataContext";

export function useAuthActions() {
  const { appData, setAppData, setBannerMessage } = useAppDataContext();
  const navigate = useNavigate();

  /**
   * تلاش برای ورود. نتیجه به AuthPage برگردانده می‌شود تا فرم
   * پیام موفقیت/خطا را نمایش دهد.
   */
  function handleLogin(email: string, password: string) {
    const result = loginUser(appData, email, password);
    setAppData(result.data);
    if (result.ok) {
      setBannerMessage(result.message);
    }
    return { ok: result.ok, message: result.message };
  }

  /**
   * تلاش برای ثبت‌نام کاربر جدید.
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
   * خروج از حساب. پس از خروج، کاربر به صفحه‌ی اصلی هدایت می‌شود
   * و پیام تأیید نمایش داده می‌شود.
   */
  function handleLogout() {
    setAppData((prev) => logoutUser(prev));
    navigate("/");
    setBannerMessage("از حساب کاربری خارج شدید.");
  }

  return { handleLogin, handleRegister, handleLogout };
}
