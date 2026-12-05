// ============================================================================
// فایل: context/AppDataContext.tsx
// نقش: Context سراسری داده‌های برنامه + Provider + هوک دسترسی
// ----------------------------------------------------------------------------
// با قرار دادن appData/setAppData/setBannerMessage در Context، از
// Prop Drilling به ده‌ها کامپوننت جلوگیری می‌شود و هوک‌های کسب‌وکار
// ============================================================================

import {
  createContext,
  useContext,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { AppData } from "../types";

/**
 * شکل مقدار Context.
 * - appData: داده‌ی اصلی برنامه
 * - setAppData: به‌روزرساننده (با پشتیبانی از functional update)
 * - setBannerMessage: تنظیم پیام بنر بالای صفحه
 */
export interface AppDataContextValue {
  appData: AppData;
  setAppData: Dispatch<SetStateAction<AppData>>;
  setBannerMessage: Dispatch<SetStateAction<string | null>>;
}

/**
 * Context با مقدار اولیه‌ی null.
 * null بودن باعث می‌شود اگر هوک خارج از Provider استفاده شود،
 * خطای واضح بدهیم (به‌جای رفتار مبهم).
 */
export const AppDataContext = createContext<AppDataContextValue | null>(null);

/**
 * هوک دسترسی به Context.
 * در صورت استفاده‌ی خارج از Provider، خطا پرتاب می‌کند.
 */
export function useAppDataContext(): AppDataContextValue {
  const contextValue = useContext(AppDataContext);
  if (!contextValue) {
    throw new Error("user AppData Context error");
  }
  return contextValue;
}
