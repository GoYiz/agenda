import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  AppShell, 
  Burger, 
  Group, 
  TextInput, 
  Text, 
  Button, 
  Container, 
  Title
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { modals } from '@mantine/modals';
import { Plus, Bell, BellRing, BellOff, Info, Check } from 'lucide-react';
import Sidebar from './components/Sidebar';
import TaskItem from './components/TaskItem';
import { db } from './services/storage';
import { translations, Language } from './services/translations';
import { Task, Project, ViewType } from './types';

const generateId = () => Math.random().toString(36).substring(2, 9);

function App() {
  const [opened, { toggle }] = useDisclosure();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentView, setCurrentView] = useState<ViewType>(ViewType.INBOX);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [lang, setLang] = useState<Language>('en');
  const [permission, setPermission] = useState<NotificationPermission>('default');

  // Track notified tasks to prevent duplicate alerts
  const notifiedTasks = useRef<Set<string>>(new Set());

  const t = translations[lang];

  // Load Initial Data
  useEffect(() => {
    const loadData = async () => {
      const [loadedTasks, loadedProjects] = await Promise.all([
        db.getTasks(),
        db.getProjects()
      ]);
      setTasks(loadedTasks);
      setProjects(loadedProjects);
    };
    loadData();

    if ('Notification' in window) {
      setPermission(window.Notification.permission);
    }
  }, []);

  // Notification Polling Logic
  useEffect(() => {
    if (permission !== 'granted') return;

    const checkInterval = setInterval(() => {
      const now = Date.now();
      
      tasks.forEach(task => {
        if (!task.completed && task.dueDate && task.reminderSet) {
          const timeDiff = now - task.dueDate;
          const notificationKey = `${task.id}-${task.dueDate}`;
          
          // Logic: If it is due (dueDate <= now) AND it was due less than 60 seconds ago.
          if (timeDiff >= 0 && timeDiff < 60000) {
             if (!notifiedTasks.current.has(notificationKey)) {
                try {
                  new window.Notification(t.reminderTitle, {
                    body: `${t.due}: ${task.title}`,
                    icon: '/vite.svg'
                  });
                } catch (e) {
                  console.error("Failed to send scheduled notification:", e);
                }
                notifiedTasks.current.add(notificationKey);
             }
          }
        }
      });
    }, 10000); // Check every 10 seconds

    return () => clearInterval(checkInterval);
  }, [tasks, permission, t]);

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      notifications.show({
        title: 'Error',
        message: 'This browser does not support desktop notifications.',
        color: 'red'
      });
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        notifications.show({
          title: 'Success',
          message: 'Notifications enabled!',
          color: 'green',
          icon: <Check size={16} />
        });
      } else {
        notifications.show({
          title: 'Permission Denied',
          message: 'You need to enable notifications to receive reminders.',
          color: 'orange'
        });
      }
    } catch (error) {
      console.error("Error requesting permission:", error);
    }
  };

  const sendTestNotification = () => {
    if (permission === 'granted') {
       try {
         console.log("Attempting to send test notification...");
         const n = new window.Notification(t.reminderTitle, {
           body: lang === 'en' ? "Test notification success! 🔔" : "测试通知发送成功！🔔",
           icon: '/vite.svg',
           requireInteraction: true // Keeps notification visible until clicked
         });
         n.onclick = () => { window.focus(); n.close(); };
         
         notifications.show({
           title: 'Sent',
           message: 'Test notification sent to system tray.',
           color: 'blue',
           icon: <Info size={16} />
         });
       } catch (e) {
         console.error("Notification Error:", e);
         notifications.show({
           title: 'Error',
           message: 'Failed to send notification. Check console for details.',
           color: 'red'
         });
       }
    } else {
       notifications.show({
         title: 'Permission Required',
         message: t.notificationPermission,
         color: 'red'
       });
    }
  };

  const handleNavigate = (view: ViewType, projectId?: string) => {
    setCurrentView(view);
    if (projectId) {
      setCurrentProjectId(projectId);
    } else {
      setCurrentProjectId(null);
    }
    // On mobile, close sidebar after nav
    if (opened) toggle();
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    let targetProjectId = 'inbox'; // Logic for 'inbox' as default if no project selected
    if (currentView === ViewType.PROJECT && currentProjectId) {
      targetProjectId = currentProjectId;
    }

    const newTask: Task = {
      id: generateId(),
      title: newTaskTitle,
      completed: false,
      projectId: targetProjectId,
      reminderSet: false,
      subtasks: [],
      createdAt: Date.now()
    };

    await db.saveTask(newTask);
    setTasks((prev) => [...prev, newTask]);
    setNewTaskTitle('');
  };

  const handleToggleTask = async (id: string) => {
    // Find task in current state instead of closure to avoid stale state
    setTasks(prevTasks => {
      const task = prevTasks.find(t => t.id === id);
      if (task) {
        const updated = { ...task, completed: !task.completed };
        // Fire and forget storage update
        db.saveTask(updated);
        return prevTasks.map(t => t.id === id ? updated : t);
      }
      return prevTasks;
    });
  };

  const handleDeleteTask = (id: string) => {
    modals.openConfirmModal({
      title: t.delete,
      children: <Text size="sm">{t.deleteTaskConfirm}</Text>,
      labels: { confirm: t.delete, cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        await db.deleteTask(id);
        setTasks(prev => prev.filter(t => t.id !== id));
        notifications.show({
          message: 'Task deleted',
          color: 'gray'
        });
      },
    });
  };

  const handleUpdateTask = async (updatedTask: Task) => {
    await db.saveTask(updatedTask);
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleAddProject = () => {
    let projectName = '';
    
    modals.open({
      title: t.projectName,
      children: (
        <>
          <TextInput 
             data-autofocus 
             placeholder="My Project" 
             onChange={(e) => projectName = e.target.value} 
             onKeyDown={(e) => {
               if (e.key === 'Enter') {
                 // Trigger the submit logic manually if needed, or just let the button handle it.
                 // Since we don't have easy access to the modal context to close it here without forwardRef,
                 // we rely on the button.
               }
             }}
          />
          <Button fullWidth onClick={async () => {
             if (projectName.trim()) {
                const newProj: Project = { id: generateId(), name: projectName, icon: 'Hash' };
                await db.saveProject(newProj);
                setProjects(prev => [...prev, newProj]);
                modals.closeAll();
             }
          }} mt="md">
            Create Project
          </Button>
        </>
      )
    });
  };

  // Filtering Logic
  const filteredTasks = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000;

    switch (currentView) {
      case ViewType.INBOX:
        return tasks.filter(t => !t.completed && t.projectId === 'inbox');
      case ViewType.TODAY:
        return tasks.filter(t => !t.completed && t.dueDate && t.dueDate >= startOfToday && t.dueDate < endOfToday);
      case ViewType.UPCOMING:
        return tasks.filter(t => !t.completed && t.dueDate && t.dueDate >= endOfToday);
      case ViewType.DONE:
        return tasks.filter(t => t.completed);
      case ViewType.PROJECT:
        return tasks.filter(t => !t.completed && t.projectId === currentProjectId);
      default:
        return tasks;
    }
  }, [tasks, currentView, currentProjectId]);

  const taskCounts = useMemo(() => {
    const counts: { [key: string]: number } = { inbox: 0, today: 0, upcoming: 0 };
    projects.forEach(p => counts[p.id] = 0);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000;

    tasks.forEach(t => {
      if (t.completed) return;
      if (t.projectId === 'inbox') counts.inbox++;
      if (t.projectId && counts[t.projectId] !== undefined) counts[t.projectId]++;
      if (t.dueDate) {
        if (t.dueDate >= startOfToday && t.dueDate < endOfToday) counts.today++;
        if (t.dueDate >= endOfToday) counts.upcoming++;
      }
    });
    return counts;
  }, [tasks, projects]);

  return (
    <AppShell
      header={{ height: 0 }} 
      navbar={{ width: 300, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Navbar p={0} style={{ borderRight: 'none' }}>
         <Sidebar 
            currentView={currentView}
            currentProjectId={currentProjectId}
            projects={projects}
            onNavigate={handleNavigate}
            onAddProject={handleAddProject}
            taskCounts={taskCounts}
            t={t}
         />
      </AppShell.Navbar>

      <AppShell.Main bg="gray.0">
        <Container size="md" pt="md">
           <Group mb="md" justify="space-between">
              <Group>
                <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                <Title order={2} fw={800} c="gray.8">
                  {currentView === ViewType.PROJECT 
                    ? projects.find(p => p.id === currentProjectId)?.name || t.projects 
                    : currentView === ViewType.INBOX ? t.inbox
                    : currentView === ViewType.TODAY ? t.today
                    : currentView === ViewType.UPCOMING ? t.upcoming
                    : t.completed
                  }
                </Title>
              </Group>
              
              <Group>
                 {permission === 'default' ? (
                    <Button 
                       variant="light" 
                       color="orange" 
                       size="xs" 
                       leftSection={<Bell size={14} />}
                       onClick={requestNotificationPermission}
                    >
                       {t.enableNotifications}
                    </Button>
                 ) : (
                    <Button 
                       variant="subtle" 
                       color={permission === 'granted' ? "gray" : "red"}
                       size="xs" 
                       leftSection={permission === 'granted' ? <BellRing size={14} /> : <BellOff size={14} />}
                       onClick={sendTestNotification}
                       title={permission === 'denied' ? t.notificationPermission : ""}
                    >
                       {t.testNotification}
                    </Button>
                 )}

                 <Button 
                    variant="default" 
                    size="xs" 
                    onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
                 >
                    {lang === 'en' ? '中文' : 'English'}
                 </Button>
              </Group>
           </Group>

           {/* Add Task Input */}
           {currentView !== ViewType.DONE && (
             <form onSubmit={handleAddTask} className="mb-6">
               <TextInput
                  size="md"
                  radius="md"
                  placeholder={`${t.addTaskPlaceholder} ${currentView === ViewType.PROJECT ? t.thisProject : t.inbox}...`}
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.currentTarget.value)}
                  rightSection={
                    <Button type="submit" size="xs" color="blue" radius="md">
                      <Plus size={16} />
                    </Button>
                  }
                  rightSectionWidth={60}
                  styles={{ input: { border: '1px solid var(--mantine-color-gray-3)' } }}
               />
             </form>
           )}

           {/* Task List */}
           <div className="space-y-2">
              {filteredTasks.length > 0 ? (
                filteredTasks.map(task => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onToggle={handleToggleTask}
                    onDelete={handleDeleteTask}
                    onUpdate={handleUpdateTask}
                    t={t}
                  />
                ))
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <div className="inline-block p-4 rounded-full bg-gray-100 mb-3">
                    <Text size="xl">🌟</Text>
                  </div>
                  <Text c="dimmed">{t.noTasks}</Text>
                </div>
              )}
           </div>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}

export default App;