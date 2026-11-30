import type { AppData, TeamMember, UserAccount } from "./types";

export interface AuthResult {
  ok: boolean;
  message: string;
  data: AppData;
}

export function getActiveUser(data: AppData): UserAccount | null {
  if (!data.currentUserId) return null;
  return data.users.find((u) => u.id === data.currentUserId) ?? null;
}

export function getActiveMember(data: AppData): TeamMember | null {
  const user = getActiveUser(data);
  if (!user) return null;
  return (
    data.members.find((m) => m.id === user.memberId || m.userId === user.id) ??
    null
  );
}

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

export function registerUser(
  data: AppData,
  name: string,
  email: string,
  password: string,
): AuthResult {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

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
  const existingUnlinkedMember = data.members.find(
    (m) => !m.userId && m.name.trim().toLowerCase() === cleanName.toLowerCase(),
  );

  let updatedMembers: TeamMember[];
  let linkedMemberId: string;

  if (existingUnlinkedMember) {
    linkedMemberId = existingUnlinkedMember.id;
    updatedMembers = data.members.map((m) =>
      m.id === existingUnlinkedMember.id ? { ...m, userId: newUserId } : m,
    );
  } else {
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

export function logoutUser(data: AppData): AppData {
  return {
    ...data,
    currentUserId: null,
  };
}
