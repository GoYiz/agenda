export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  projectId: string;
  dueDate?: number; // timestamp
  reminderSet: boolean;
  subtasks: SubTask[];
  createdAt: number;
}

export interface Project {
  id: string;
  name: string;
  icon: 'Briefcase' | 'User' | 'Hash';
}

export enum ViewType {
  INBOX = 'INBOX',
  TODAY = 'TODAY',
  UPCOMING = 'UPCOMING',
  DONE = 'DONE',
  PROJECT = 'PROJECT'
}
