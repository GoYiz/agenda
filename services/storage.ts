import Dexie, { type Table } from 'dexie';
import { Task, Project } from '../types';

// --- Database Interface (Adapter Pattern) ---
export interface DatabaseAdapter {
  getTasks(): Promise<Task[]>;
  saveTask(task: Task): Promise<void>;
  deleteTask(id: string): Promise<void>;
  getProjects(): Promise<Project[]>;
  saveProject(project: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;
}

// --- 1. Dexie Implementation (IndexedDB) ---
class AgendaDexie extends Dexie implements DatabaseAdapter {
  tasks!: Table<Task, string>;
  projects!: Table<Project, string>;

  constructor() {
    super('AgendaDB');
    (this as any).version(1).stores({
      tasks: 'id, title, projectId, completed, dueDate',
      projects: 'id, name'
    });
  }

  async getTasks(): Promise<Task[]> {
    return await this.tasks.toArray();
  }

  async saveTask(task: Task): Promise<void> {
    await this.tasks.put(task);
  }

  async deleteTask(id: string): Promise<void> {
    await this.tasks.delete(id);
  }

  async getProjects(): Promise<Project[]> {
    const projects = await this.projects.toArray();
    if (projects.length === 0) {
      // Seed default projects
      const defaults: Project[] = [
        { id: 'p-work', name: 'Work', icon: 'Briefcase' },
        { id: 'p-personal', name: 'Personal', icon: 'User' },
      ];
      await this.projects.bulkPut(defaults);
      return defaults;
    }
    return projects;
  }

  async saveProject(project: Project): Promise<void> {
    await this.projects.put(project);
  }

  async deleteProject(id: string): Promise<void> {
    await this.projects.delete(id);
  }
}

// --- 2. SQLite Implementation (Simulation/Stub for Client-Side) ---
class SqliteAdapter implements DatabaseAdapter {
  private dbPath: string;

  constructor(path: string = 'agenda.db') {
    this.dbPath = path;
    console.log(`[SQLite] Initialized at ${this.dbPath}`);
  }

  async getTasks(): Promise<Task[]> {
    console.log("[SQLite] SELECT * FROM tasks");
    throw new Error("SQLite adapter requires Server-Side Environment (Node.js). Use Dexie for Browser.");
  }

  async saveTask(task: Task): Promise<void> {
    console.log("[SQLite] INSERT OR REPLACE INTO tasks ...", task);
    throw new Error("SQLite adapter requires Server-Side Environment.");
  }

  async deleteTask(id: string): Promise<void> {
    console.log(`[SQLite] DELETE FROM tasks WHERE id = ${id}`);
  }

  async getProjects(): Promise<Project[]> {
    console.log("[SQLite] SELECT * FROM projects");
    return [];
  }

  async saveProject(project: Project): Promise<void> {
    console.log("[SQLite] INSERT OR REPLACE INTO projects ...", project);
  }

  async deleteProject(id: string): Promise<void> {
    console.log(`[SQLite] DELETE FROM projects WHERE id = ${id}`);
  }
}

// --- Switcher Configuration ---
const DB_MODE: 'DEXIE' | 'SQLITE' = 'DEXIE';

export const db = DB_MODE === 'DEXIE' ? new AgendaDexie() : new SqliteAdapter();