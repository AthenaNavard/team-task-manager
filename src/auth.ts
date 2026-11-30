import { AppData, TeamMember, UserAccount } from "./types";

// بخش ۱: قرارداد گزارش کار (AuthResult)
export interface AuthResult {
  ok: boolean;
  message: string;
  data: AppData;
}
//  بخش ۲: کاربری که الان پشت سیستمه کیه؟ (getActiveUser)
export function getActiveUser(data: AppData): UserAccount | null {
  if (!data.currentUserId) return null;
  return data.users.find((u) => u.id === data.currentUserId) ?? null;
}
// بخش ۳: این کاربر لاگین کرده، چه نقشی در تیم داره؟ (getActiveMember)
export function getActiveMember(data: AppData): TeamMember | null {
  const user = getActiveUser(data);
  if (!user) return null;
  return (
    data.members.find((m) => m.id === user.memberId || m.userId === user.id) ??
    null
  );
}
//  بخش ۴: ورود به سیستم (loginUser)
export function loginUser(
  data: AppData,
  email: string,
  password: string,
): AuthResult {
  const normalizedEmail = email.trim().toLocaleLowerCase();
  const matchedUser = data.users.find();
}
