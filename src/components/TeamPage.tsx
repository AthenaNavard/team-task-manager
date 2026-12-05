import { type FormEvent, useState } from "react";
import type { Role, TeamMember, UserAccount } from "../types";
import { motion } from "motion/react";
import { fadeUpItem, staggerContainer } from "../motion";

/**
 * props ورودی صفحه‌ی اعضای تیم.
 */
interface TeamPageProps {
  /** همه‌ی اعضای تیم. */
  members: TeamMember[];
  /** همه‌ی حساب‌های کاربری (برای نمایش ایمیل عضو متصل). */
  users: UserAccount[];
  /** عضو متناظر با کاربر واردشده (برای تعیین دسترسی). */
  currentMember: TeamMember | null;
  /** افزودن عضو جدید. */
  onAddMember: (name: string, role: Role) => { ok: boolean; message: string };
  /** ویرایش نام و نقش عضو. */
  onUpdateMember: (
    memberId: string,
    name: string,
    role: Role,
  ) => { ok: boolean; message: string };
}

/**
 * کامپوننت صفحه‌ی اعضای تیم.
 */
export function TeamPage({
  members,
  users,
  currentMember,
  onAddMember,
  onUpdateMember,
}: TeamPageProps) {
  /** آیا کاربر فعلی مدیر است؟ */
  const isAdmin = currentMember?.role === "admin";

  /** state فرم افزودن عضو. */
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<Role>("member");
  const [formError, setFormError] = useState<string | null>(null);

  /** state ویرایش درجا (inline) یک عضو. */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<Role>("member");
  const [editError, setEditError] = useState<string | null>(null);

  /**
   * پردازش فرم افزودن عضو.
   * قوانین: کاربر باید مدیر باشد و نام حداقل ۲ حرف داشته باشد.
   */
  function handleAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (!isAdmin) {
      setFormError("فقط کاربر با نقش «مدیر» می‌تواند عضو جدید اضافه کند.");
      return;
    }

    if (newName.trim().length < 2) {
      setFormError("نام عضو تیم باید حداقل ۲ حرف باشد.");
      return;
    }

    const result = onAddMember(newName, newRole);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setNewName("");
    setNewRole("member");
  }

  /** شروع ویرایش یک عضو: مقدارهای فعلی در فرم قرار می‌گیرند. */
  function startEditing(member: TeamMember) {
    setEditingId(member.id);
    setEditName(member.name);
    setEditRole(member.role);
    setEditError(null);
  }

  /**
   * ذخیره‌ی ویرایش عضو.
   * قوانین: کاربر باید مدیر باشد و نام حداقل ۲ حرف داشته باشد.
   */
  function handleSaveEdit(e: FormEvent<HTMLFormElement>, memberId: string) {
    e.preventDefault();
    setEditError(null);

    if (!isAdmin) {
      setEditError("فقط «مدیر» امکان تغییر اطلاعات یا نقش اعضا را دارد.");
      return;
    }

    if (editName.trim().length < 2) {
      setEditError("نام عضو تیم باید حداقل ۲ حرف باشد.");
      return;
    }

    const result = onUpdateMember(memberId, editName, editRole);
    if (!result.ok) {
      setEditError(result.message);
      return;
    }

    setEditingId(null);
  }

  /**
   * ایمیل حساب متصل به یک عضو را پیدا می‌کند.
   * اگر عضو حساب نداشته باشد، null برمی‌گرداند.
   */
  function getLinkedUserEmail(member: TeamMember): string | null {
    const matched = users.find(
      (u) => u.id === member.userId || u.memberId === member.id,
    );
    return matched ? matched.email : null;
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* سربرگ صفحه + شمارنده‌ی اعضا */}
      <div className="border-b border-neutral-950 pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">اعضای تیم</h1>
          <p className="mt-1 text-sm text-neutral-600">
            هر عضو تیم می‌تواند به‌عنوان مسئول تسک‌ها انتخاب شود؛ حساب‌های
            ثبت‌نام‌شده به‌صورت خودکار به عضو متناظر وصل می‌شوند.
          </p>
        </div>
        <div className="text-sm font-medium tabular-nums">
          تعداد اعضا: {members.length}
        </div>
      </div>

      {/* فرم افزودن عضو: فقط برای مدیر نمایش داده می‌شود */}
      {isAdmin ? (
        <section
          aria-label="افزودن عضو جدید"
          className="border border-neutral-950 p-5 sm:p-6 bg-white"
        >
          <h2 className="text-base font-bold mb-4">افزودن عضو جدید</h2>

          {formError && (
            <div
              role="alert"
              className="mb-4 border border-neutral-950 bg-neutral-950 text-white px-3.5 py-2.5 text-sm"
            >
              {formError}
            </div>
          )}

          <form
            onSubmit={handleAddSubmit}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            noValidate
          >
            <div>
              <label
                htmlFor="member-name"
                className="block text-sm font-medium mb-1.5"
              >
                نام عضو
              </label>
              <input
                id="member-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثلاً: مریم رضایی"
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="member-role"
                className="block text-sm font-medium mb-1.5"
              >
                نقش در تیم
              </label>
              <select
                id="member-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as Role)}
                className="w-full border border-neutral-400 bg-white px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
              >
                <option value="member">عضو عادی</option>
                <option value="admin">مدیر</option>
              </select>
            </div>

            <button
              type="submit"
              className="border border-neutral-950 bg-neutral-950 text-white px-4 py-2 text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              افزودن به تیم
            </button>
          </form>
        </section>
      ) : (
        <div className="border border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
          شما با نقش «عضو عادی» وارد شده‌اید. افزودن عضو یا تغییر نقش و نام اعضا
          فقط برای کاربر «مدیر» فعال است.
        </div>
      )}

      {/* فهرست اعضا */}
      <section aria-label="فهرست اعضای تیم" className="space-y-3">
        <h2 className="text-base font-bold">فهرست اعضا</h2>

        {members.length === 0 ? (
          <div className="border border-neutral-300 p-8 text-center text-sm text-neutral-600">
            هنوز هیچ عضوی در تیم ثبت نشده است.
          </div>
        ) : (
          <div className="border border-neutral-950 divide-y divide-neutral-200">
            {members.map((member) => {
              const linkedEmail = getLinkedUserEmail(member);
              const isEditing = editingId === member.id;

              return (
                <motion.div
                  variants={fadeUpItem}
                  key={member.id}
                  className="p-4 sm:p-5 bg-white"
                >
                  {isEditing ? (
                    /* حالت ویرایش درجا */
                    <form
                      onSubmit={(e) => handleSaveEdit(e, member.id)}
                      className="space-y-3"
                      noValidate
                    >
                      {editError && (
                        <div
                          role="alert"
                          className="border border-neutral-950 bg-neutral-950 text-white px-3 py-2 text-xs"
                        >
                          {editError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          aria-label="ویرایش نام عضو"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="border border-neutral-950 px-3 py-1.5 text-sm focus:outline-none"
                        />
                        <select
                          aria-label="ویرایش نقش عضو"
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as Role)}
                          className="border border-neutral-950 px-3 py-1.5 text-sm bg-white focus:outline-none"
                        >
                          <option value="member">عضو عادی</option>
                          <option value="admin">مدیر</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="border border-neutral-950 bg-neutral-950 text-white px-3 py-1.5 text-xs font-medium cursor-pointer"
                          >
                            ذخیره تغییر
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditError(null);
                            }}
                            className="border border-neutral-400 px-3 py-1.5 text-xs cursor-pointer"
                          >
                            انصراف
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    /* حالت نمایش عادی عضو */
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-base text-neutral-950">
                            {member.name}
                          </span>
                          <span
                            className={`text-xs px-2 py-0.5 border ${
                              member.role === "admin"
                                ? "border-neutral-950 bg-neutral-950 text-white"
                                : "border-neutral-400 bg-white text-neutral-800"
                            }`}
                          >
                            {member.role === "admin" ? "مدیر" : "عضو عادی"}
                          </span>
                        </div>
                        <div className="text-xs text-neutral-600">
                          {linkedEmail
                            ? `دارای حساب کاربری: ${linkedEmail}`
                            : "عضو تیم (بدون حساب ورود ثبت‌شده)"}
                        </div>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => startEditing(member)}
                          className="border border-neutral-950 px-3 py-1.5 text-xs font-medium hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer"
                        >
                          ویرایش عضو
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
