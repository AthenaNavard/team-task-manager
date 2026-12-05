// ============================================================================
// فایل: hooks/useMemberActions.ts
// نقش: هوک مدیریت اعضای تیم (افزودن/ویرایش) با کنترل دسترسی مبتنی بر نقش
// ----------------------------------------------------------------------------
// قوانین دسترسی (فقط admin) در همین هوک اعمال می‌شوند تا از هر جایی که
// این توابع صدا زده شوند، امنیت تضمین شود.
// ============================================================================

import { getActiveMember } from "../auth";
import { useAppDataContext } from "../context/AppDataContext";
import type { Role, TeamMember } from "../types";

export function useMemberActions() {
  const { appData, setAppData, setBannerMessage } = useAppDataContext();
  // عضو فعال از روی appData مشتق می‌شود تا همیشه به‌روز باشد
  const activeMember = getActiveMember(appData);

  /**
   * افزودن عضو جدید.
   * - فقط admin مجاز است.
   * - نام trim می‌شود.
   * - شناسه با Date.now() تولید می‌شود (یکتایی ساده).
   */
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

  /**
   * ویرایش نام/نقش عضو.
   * علاوه بر members، نام را در users نیز همگام می‌کند تا اگر کاربری
   * به این عضو متصل است، نامش در هدر به‌روز شود.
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

  return { handleAddMember, handleUpdateMember };
}
