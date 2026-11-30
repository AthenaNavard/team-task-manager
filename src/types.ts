export type Role = "admin" | "member";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "in-progress" | "done";

export interface TeamMember {
  id: string;
  name: string;
  role: Role;
  userId?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  password: string;
  memberId?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  createdAt: string; // تاریخ ایجاد به‌صورت ISO یا YYYY-MM-DD
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedTo?: string; // شناسه عضو تیم که وظیفه به او اختصاص داده شده است
  dueDate?: string; // تاریخ سررسید به‌صورت ISO یا YYYY-MM-DD
}

export interface AppData {
  users: UserAccount[];
  members: TeamMember[];
  projects: Project[];
  tasks: Task[];
  currentUserId: string | null;
  dismissedReminderKeys: string[]; // جلوگیری از نمایش تکراری یادآوری‌ها
}
