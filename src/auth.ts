import type { AppData, TeamMember, UserAccount } from "./types";

/**
 * خروجی مشترک توابع احراز هویت.
 * - ok      : آیا عملیات موفق بود؟
 * - message : پیام قابل نمایش به کاربر (موفق یا خطا).
 * - data    : وضعیت داده‌ی برنامه پس از عملیات.
 */
export interface AuthResult {
  ok: boolean;
  message: string;
  data: AppData;
}
/**
 * کاربری را که «همین حالا وارد شده» برمی‌گرداند.
 * اگر کسی وارد نشده باشد یا شناسه‌ی ذخیره‌شده معتبر نباشد، null می‌دهد.
 */
export function getActiveUser(data: AppData): UserAccount | null {
  if (!data.currentUserId) return null;
  return data.users.find((u) => u.id === data.currentUserId) ?? null;
}
/**
 * عضو تیمِ متناظر با کاربر فعال را برمی‌گرداند.
 * اتصال از دو راه بررسی می‌شود تا داده‌های قدیمی هم پشتیبانی شوند:
 *   ۱) member.id === user.memberId
 *   ۲) member.userId === user.id
 */
export function getActiveMember(data: AppData): TeamMember | null {
  const user = getActiveUser(data);
  if (!user) return null;
  return (
    data.members.find((m) => m.id === user.memberId || m.userId === user.id) ??
    null
  );
}
/**
 * ورود کاربر با ایمیل و رمز عبور.
 *
 * قانون اعتبارسنجی:
 *   ایمیل با حروف کوچک و بدون فاصله‌ی اضافی مقایسه می‌شود تا
 *   "Sara@Example.com" و "sara@example.com" یکی باشند.
 *
 * در صورت موفقیت، currentUserId روی کاربر پیدا‌شده تنظیم می‌شود.
 */
export function loginUser(
  data: AppData,
  email: string,
  password: string,
): AuthResult {
  const normalizedEmail = email.trim().toLowerCase();
  const matchedUser = data.users.find(
    (u) => u.email === normalizedEmail && u.password === password,
  );

  if (!matchedUser) {
    return {
      ok: false,
      message: "ایمیل یا رمز عبور نادرست است.",
      data,
    };
  }

  return {
    ok: true,
    message: `خوش آمدید، ${matchedUser.name}.`,
    data: {
      ...data,
      currentUserId: matchedUser.id,
    },
  };
}
/**
 * ساخت حساب کاربری جدید و ورود خودکار با آن.
 *
 * قوانین کسب‌وکار:
 *   ۱) ایمیل تکراری مجاز نیست.
 *   ۲) اگر عضوی با همین نام و «بدون حساب» از قبل در تیم باشد،
 *      حساب جدید به همان عضو وصل می‌شود (جلوگیری از عضو تکراری).
 *   ۳) اگر تیم هنوز هیچ مدیری ندارد، اولین کاربر نقش «مدیر» می‌گیرد؛
 *      در غیر این صورت «عضو عادی» می‌شود.
 */
export function registerUser(
  data: AppData,
  name: string,
  email: string,
  password: string,
): AuthResult {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  // قانون ۱: ایمیل نباید قبلاً ثبت شده باشد.
  const alreadyExists = data.users.some((u) => u.email === cleanEmail);
  if (alreadyExists) {
    return {
      ok: false,
      message:
        "این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید یا ایمیل دیگری وارد کنید.",
      data,
    };
  }

  const newUserId = `user-${Date.now()}`;

  // قانون ۲: جست‌وجوی عضو بدون حساب با نام یکسان.
  const existingUnlinkedMember = data.members.find(
    (m) => !m.userId && m.name.trim().toLowerCase() === cleanName.toLowerCase(),
  );

  let updatedMembers: TeamMember[];
  let linkedMemberId: string;

  if (existingUnlinkedMember) {
    // عضو موجود را به حساب جدید وصل می‌کنیم.
    linkedMemberId = existingUnlinkedMember.id;
    updatedMembers = data.members.map((m) =>
      m.id === existingUnlinkedMember.id ? { ...m, userId: newUserId } : m,
    );
  } else {
    // قانون ۳: عضو تازه بساز و نقش اولیه را تعیین کن.
    linkedMemberId = `member-${Date.now()}`;
    const newMember: TeamMember = {
      id: linkedMemberId,
      name: cleanName,
      role: data.members.some((m) => m.role === "admin") ? "member" : "admin",
      userId: newUserId,
    };
    updatedMembers = [...data.members, newMember];
  }

  const newUser: UserAccount = {
    id: newUserId,
    name: cleanName,
    email: cleanEmail,
    password,
    memberId: linkedMemberId,
  };

  return {
    ok: true,
    message: "حساب کاربری با موفقیت ساخته شد.",
    data: {
      ...data,
      users: [...data.users, newUser],
      members: updatedMembers,
      currentUserId: newUserId,
    },
  };
}
/**
 * خروج از حساب: فقط currentUserId را پاک می‌کند.
 * داده‌ها (حساب‌ها، پروژه‌ها و تسک‌ها) دست‌نخورده می‌مانند.
 */
export function logoutUser(data: AppData): AppData {
  return {
    ...data,
    currentUserId: null,
  };
}
