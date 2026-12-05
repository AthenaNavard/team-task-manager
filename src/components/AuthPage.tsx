import { type FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";

/**
 * props ورودی صفحه‌ی احراز هویت.
 */
interface AuthPageProps {
  /** تابع ورود؛ خروجی آن موفقیت/پیام خطا را مشخص می‌کند. */
  onLogin: (
    email: string,
    password: string,
  ) => { ok: boolean; message: string };
  /** تابع ثبت‌نام؛ خروجی آن موفقیت/پیام خطا را مشخص می‌کند. */
  onRegister: (
    name: string,
    email: string,
    password: string,
  ) => { ok: boolean; message: string };
  /** پیام وضعیت عمومی که از والد (App) می‌آید. */
  statusMessage: string | null;
  onDismissStatus: () => void;
}

/**
 * کامپوننت صفحه‌ی ورود/ثبت‌نام.
 */
export function AuthPage({
  onLogin,
  onRegister,
  statusMessage,
  onDismissStatus,
}: AuthPageProps) {
  /** حالت فرم: ورود یا ثبت‌نام. */
  const [mode, setMode] = useState<"login" | "register">("login");
  /** مقادیر فیلدهای فرم. */
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  /** پیام خطای اعتبارسنجی/عملیات. */
  const [errorText, setErrorText] = useState<string | null>(null);
  /** آیا رمز عبور به‌صورت متن ساده نمایش داده شود؟ */
  const [showPassword, setShowPassword] = useState(false);

  /**
   * پردازش ارسال فرم.
   * ابتدا اعتبارسنجی‌های ساده انجام می‌شود، سپس تابع مناسب (ورود/ثبت‌نام)
   * فراخوانی می‌شود و در صورت خطا، پیام آن نمایش داده می‌شود.
   */
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorText(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorText("لطفا یک ایمیل معتبر وارد کنید");
      return;
    }
    if (password.length < 4) {
      setErrorText("رمز عبور باید حداقل ۴ کاراکتر باشد.");
      return;
    }
    if (mode === "register") {
      if (name.trim().length < 3) {
        setErrorText("لطفاً نام و نام خانوادگی (حداقل۳ حرف) را وارد کنید.");
        return;
      }
      const res = onRegister(name, cleanEmail, password);
      if (!res.ok) {
        setErrorText(res.message);
      }
    } else {
      const res = onLogin(cleanEmail, password);
      if (!res.ok) {
        setErrorText(res.message);
      }
    }
  }

  /**
   * پر کردن خودکار فرم با حساب نمونه‌ی مدیر، برای تست سریع برنامه.
   */
  function fillDemoAdmin() {
    setMode("login");
    setEmail("sara@example.com");
    setPassword("123456");
    setErrorText(null);
  }

  return (
    <main className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col justify-between px-4 py-8 sm:px-8">
      {/* کارت اصلی فرم */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-md w-full mx-auto my-auto border border-neutral-950 bg-white p-6 sm:p-8 shadow-sm"
      >
        {/* سربرگ: عنوان و توضیح کوتاه برنامه */}
        <div className="border-b border-neutral-200 pb-5 mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            میز کار تیمی
          </h1>
          <p className="mt-2 text-sm text-neutral-600 leading-6">
            پروژه ها،اعضای تیم و وظایف روزانه را در یک فضای ساده مدیریت کنید.
          </p>
        </div>

        {/* تب‌های انتخاب حالت ورود یا ثبت‌نام */}
        <div
          role="tablist"
          aria-label="انتخاب حالت ورود یا ثبت‌نام"
          className="grid grid-cols-2 border border-neutral-950 bg-neutral-100 p-0.5 mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setErrorText(null);
            }}
            className={`py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-neutral-950 text-white"
                : "bg-transparent text-neutral-800 hover:text-neutral-950"
            }`}
          >
            ورود به حساب
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => {
              setMode("register");
              setErrorText(null);
            }}
            className={`py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              mode === "register"
                ? "bg-neutral-950 text-white"
                : "bg-transparent text-neutral-800 hover:text-neutral-950"
            }`}
          >
            ثبت نام جدید
          </button>
        </div>

        {/* پیام وضعیت عمومی که از والد می‌آید */}
        {statusMessage && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 border border-neutral-950 bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-950"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={onDismissStatus}
              aria-label="بستن اعلان"
              className="border border-neutral-400 bg-white px-2 py-0.5 text-xs font-medium text-neutral-900 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              بستن
            </button>
          </div>
        )}

        {/* هشدار خطای فرم */}
        {errorText && (
          <div
            role="alert"
            className="mb-4 border border-neutral-950 bg-neutral-950 px-3.5 py-2.5 text-sm text-white"
          >
            {errorText}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* فیلد نام: فقط در حالت ثبت‌نام نمایش داده می‌شود */}
          {mode === "register" && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-sm font-medium text-neutral-950 mb-1.5"
              >
                نام و نام خانوادگی
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثلاً: نیما کریمی"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          )}

          {/* فیلد ایمیل: dir=ltr چون ایمیل همیشه چپ‌به‌راست است */}
          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-neutral-950 mb-1.5"
            >
              ایمیل
            </label>
            <input
              id="auth-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          {/* فیلد رمز عبور همراه با دکمه‌ی نمایش/پنهان‌سازی */}
          <div>
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-neutral-950 mb-1.5"
            >
              رمز عبور
            </label>

            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="حداقل ۴ کاراکتر"
                className="w-full border border-neutral-400 bg-white px-3 py-2 pl-10 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />

              {/* دکمه‌ی چشم: نوع اینپوت را بین text و password تغییر می‌دهد */}
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1} // جلوگیری از پرش فوکوس فرم هنگام زدن کلید Tab
                className="absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-500 hover:text-neutral-800 transition-colors cursor-pointer"
                title={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
                aria-label={
                  showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"
                }
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* دکمه‌ی ارسال فرم */}
          <button
            type="submit"
            className="w-full border border-neutral-950 bg-neutral-950 text-white py-2.5 text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {mode === "login" ? "ورود" : "ساخت حساب و ورود"}
          </button>
        </form>

        {/* حساب نمونه‌ی مدیر برای تست سریع */}
        <div className="mt-5 pt-4 border-t border-neutral-200 flex items-center justify-between gap-2 text-xs text-neutral-600">
          <span>حساب نمونه مدیر: sara@example.com</span>
          <button
            type="button"
            onClick={fillDemoAdmin}
            className="underline text-neutral-950 font-medium hover:text-neutral-600 cursor-pointer"
          >
            پر کردن خودکار
          </button>
        </div>
      </motion.div>
    </main>
  );
}
