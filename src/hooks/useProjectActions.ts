// ============================================================================
// فایل: hooks/useProjectActions.ts
// نقش: هوک مدیریت پروژه‌ها (ایجاد و باز کردن)
// ----------------------------------------------------------------------------
// «باز کردن» فقط ناوبری به مسیر /project-detail/:projectId است تا
// شناسه در URL بماند و Refresh صفحه، پروژه را از دست ندهد.
// ============================================================================

import { useNavigate } from "react-router-dom";
import { useAppDataContext } from "../context/AppDataContext";
import type { Project } from "../types";

export function useProjectActions() {
  const { setAppData, setBannerMessage } = useAppDataContext();
  const navigate = useNavigate();

  /**
   * ایجاد پروژه‌ی جدید.
   * اعتبارسنجی اصلی (طول عنوان و وجود تاریخ) در ProjectsPage انجام
   * می‌شود تا خطا نزدیک به فرم نمایش داده شود.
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

    // پروژه‌ی جدید به ابتدای فهرست اضافه می‌شود
    setAppData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
    }));
    setBannerMessage(`پروژه «${cleanTitle}» ایجاد شد.`);
    return { ok: true, message: "پروژه ساخته شد." };
  }

  /**
   * باز کردن صفحه‌ی جزئیات پروژه.
   * شناسه در URL قرار می‌گیرد (نه در State) تا با Refresh حفظ شود.
   */
  function handleOpenProject(projectId: string) {
    navigate(`/project-detail/${projectId}`);
  }

  return { handleCreateProject, handleOpenProject };
}
