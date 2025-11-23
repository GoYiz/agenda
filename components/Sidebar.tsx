import React from 'react';
import {
  Inbox,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Briefcase,
  User,
  Plus,
  Hash,
  Layout
} from 'lucide-react';
import { ViewType, Project } from '../types';
import { NavLink, Text, Group, ActionIcon, ThemeIcon, Stack, ScrollArea, Box, Divider } from '@mantine/core';
import { Translation } from '../services/translations';

interface SidebarProps {
  currentView: ViewType;
  currentProjectId: string | null;
  projects: Project[];
  onNavigate: (view: ViewType, projectId?: string) => void;
  onAddProject: () => void;
  taskCounts: { [key: string]: number };
  t: Translation;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  currentProjectId,
  projects,
  onNavigate,
  onAddProject,
  taskCounts,
  t
}) => {

  const MainLink = ({
    view,
    icon: Icon,
    label,
    count
  }: {
    view: ViewType,
    icon: React.ElementType,
    label: string,
    count?: number
  }) => {
    const isActive = currentView === view;
    return (
      <NavLink
        active={isActive}
        label={
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" fw={500}>{label}</Text>
            {count !== undefined && count > 0 && (
              <Text size="xs" c="dimmed" bg="var(--mantine-color-default-hover)" style={{ borderRadius: 4, padding: '2px 6px' }}>
                {count}
              </Text>
            )}
          </Group>
        }
        leftSection={<Icon size={18} />}
        onClick={() => onNavigate(view)}
        variant="light"
        color={isActive ? 'blue' : 'gray'}
        style={{ borderRadius: 8, marginBottom: 4 }}
      />
    );
  };

  return (
    <Stack h="100%" p="md" gap="lg" bg="var(--mantine-color-body)" style={{ borderRight: '1px solid var(--mantine-color-default-border)' }}>
      {/* Header */}
      <Group>
        <ThemeIcon size="lg" radius="md" variant="gradient" gradient={{ from: 'blue', to: 'cyan' }}>
          <Layout size={18} />
        </ThemeIcon>
        <Text fw={700} size="lg">{t.appTitle}</Text>
      </Group>

      {/* Overview */}
      <Box>
        <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="xs" px="xs">{t.overview}</Text>
        <MainLink view={ViewType.INBOX} icon={Inbox} label={t.inbox} count={taskCounts['inbox']} />
        <MainLink view={ViewType.TODAY} icon={Calendar} label={t.today} count={taskCounts['today']} />
        <MainLink view={ViewType.UPCOMING} icon={CalendarDays} label={t.upcoming} count={taskCounts['upcoming']} />
        <MainLink view={ViewType.DONE} icon={CheckCircle2} label={t.completed} />
      </Box>

      {/* Projects */}
      <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Group justify="space-between" mb="xs" px="xs">
          <Text size="xs" fw={700} c="dimmed" tt="uppercase">{t.projects}</Text>
          <ActionIcon variant="subtle" size="sm" color="gray" onClick={onAddProject}>
            <Plus size={14} />
          </ActionIcon>
        </Group>

        <ScrollArea style={{ flex: 1 }}>
          {projects.map((p) => (
            <NavLink
              key={p.id}
              active={currentView === ViewType.PROJECT && currentProjectId === p.id}
              label={
                <Group justify="space-between" wrap="nowrap">
                  <Text size="sm" fw={500}>{p.name}</Text>
                  {taskCounts[p.id] > 0 && (
                    <Text size="xs" c="dimmed">{taskCounts[p.id]}</Text>
                  )}
                </Group>
              }
              leftSection={
                p.icon === 'Briefcase' ? <Briefcase size={18} /> :
                  p.icon === 'User' ? <User size={18} /> : <Hash size={18} />
              }
              onClick={() => onNavigate(ViewType.PROJECT, p.id)}
              variant="light"
              color={currentView === ViewType.PROJECT && currentProjectId === p.id ? 'blue' : 'gray'}
              style={{ borderRadius: 8, marginBottom: 4 }}
            />
          ))}
        </ScrollArea>
      </Box>

      <Divider />

      <Group gap="xs" px="xs">
        <Box w={8} h={8} bg="emerald" style={{ borderRadius: '50%' }} />
        <Text size="xs" c="dimmed">{t.offlineReady}</Text>
      </Group>
    </Stack>
  );
};

export default Sidebar;