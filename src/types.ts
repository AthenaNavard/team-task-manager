export type Role = "admin" | "member";

export type TaskPriority = "low" | "medium" | "high";

export type TaskStatus = "todo" | "in_progress" | "done";

export interface TeamMember {
  id: string;
  name: string;
  role: Role;
  userId?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string; // فقط برای شبیه‌سازی آموزشی در localStorage
  memberId: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assigneeId: string;
}

export interface AppData {
  users: UserAccount[];
  members: TeamMember[];
  projects: Project[];
  tasks: Task[];
  currentUserId: string | null;
  dismissedReminderKeys: string[];
}
