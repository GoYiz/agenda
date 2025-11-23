import React, { useState, useRef } from 'react';
import { 
  Trash2, 
  Calendar as CalendarIcon, 
  Sparkles, 
  ChevronDown, 
  ChevronRight, 
  Bell, 
  Clock
} from 'lucide-react';
import { Task } from '../types';
import { generateSubtasks } from '../services/gemini';
import { Translation } from '../services/translations';
import { 
  Card, 
  Checkbox, 
  Group, 
  Text, 
  ActionIcon, 
  Collapse, 
  Button, 
  TextInput, 
  Loader,
  Box,
  Popover,
  Stack
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { DatePicker, TimeInput } from '@mantine/dates';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (task: Task) => void;
  t: Translation;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onUpdate, t }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  
  // Create refs for time input
  const timeInputRef = useRef<HTMLInputElement>(null);

  const updateTaskDate = (date: Date | null, timeStr?: string) => {
    if (!date) {
      onUpdate({ ...task, dueDate: undefined, reminderSet: false });
      return;
    }

    const newDate = new Date(date);
    
    // Get current time from the task or use 00:00 / current time string
    let hours = newDate.getHours();
    let minutes = newDate.getMinutes();

    if (timeStr) {
      const [h, m] = timeStr.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        hours = h;
        minutes = m;
      }
    } else if (task.dueDate) {
      // Preserve existing time if no new time string provided
      const prev = new Date(task.dueDate);
      hours = prev.getHours();
      minutes = prev.getMinutes();
    }

    newDate.setHours(hours, minutes, 0, 0);
    onUpdate({ ...task, dueDate: newDate.getTime(), reminderSet: true });
  };

  const handleDateSelect = (val: Date | null) => {
    // Determine the current time string to preserve it
    let currentTimeStr = "09:00"; // Default
    if (task.dueDate) {
        const d = new Date(task.dueDate);
        currentTimeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    updateTaskDate(val, currentTimeStr);
    // Do not close popover here
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const timeStr = e.target.value;
    if (task.dueDate) {
        updateTaskDate(new Date(task.dueDate), timeStr);
    } else {
        // If no date selected yet, pick today + time
        updateTaskDate(new Date(), timeStr);
    }
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';

    const today = new Date();
    const isToday = date.getDate() === today.getDate() && 
                    date.getMonth() === today.getMonth() && 
                    date.getFullYear() === today.getFullYear();
    
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (isToday) return `${t.todayDate} ${timeStr}`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ` ${timeStr}`;
  };

  // Safe check for API Key existence
  const hasApiKey = typeof process !== 'undefined' && process.env && process.env.API_KEY;

  const handleGenerateSubtasks = async () => {
    if (!hasApiKey) {
        notifications.show({
            title: 'Config Error',
            message: 'Please set API_KEY in your environment to use AI features.',
            color: 'red'
        });
        return;
    }
    setIsAiLoading(true);
    try {
        const newSubtasks = await generateSubtasks(task.title);
        onUpdate({
            ...task,
            subtasks: [...task.subtasks, ...newSubtasks]
        });
        setIsExpanded(true);
        notifications.show({
            title: 'AI Breakdown',
            message: 'Subtasks generated successfully!',
            color: 'violet',
            icon: <Sparkles size={16} />
        });
    } catch (err) {
        console.error(err);
        notifications.show({
            title: 'AI Error',
            message: 'Failed to generate subtasks. Please try again.',
            color: 'red'
        });
    } finally {
        setIsAiLoading(false);
    }
  };

  const toggleSubtask = (subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => 
        st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdate({ ...task, subtasks: updatedSubtasks });
  };

  // Helper to get time string for input value
  const getTimeString = () => {
      if (!task.dueDate) return '';
      const d = new Date(task.dueDate);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const getDateButtonColor = () => {
      if (task.completed) return 'gray';
      if (!task.dueDate) return 'gray';
      // Overdue check
      if (task.dueDate < Date.now()) return 'red';
      return 'blue';
  };

  return (
    <Card 
      withBorder 
      padding="sm" 
      radius="md" 
      mb="xs"
      className="group"
      bg={task.completed ? 'var(--mantine-color-default-hover)' : 'var(--mantine-color-body)'}
      style={{ 
        transition: 'background-color 0.2s',
        opacity: task.completed ? 0.6 : 1,
      }}
      onMouseEnter={(e) => {
         if (!task.completed) e.currentTarget.style.backgroundColor = 'var(--mantine-color-default-hover)';
      }}
      onMouseLeave={(e) => {
         if (!task.completed) e.currentTarget.style.backgroundColor = 'var(--mantine-color-body)';
      }}
    >
      <Group align="flex-start" wrap="nowrap">
        <Checkbox 
          checked={task.completed} 
          onChange={() => onToggle(task.id)}
          color="emerald"
          radius="xl"
          size="sm"
          mt={6}
        />
        
        <Box style={{ flex: 1 }}>
          <Group justify="space-between" wrap="nowrap" align="flex-start">
             <TextInput 
                variant="unstyled"
                value={task.title}
                onChange={(e) => onUpdate({...task, title: e.target.value})}
                size="sm"
                styles={{ 
                    input: { 
                        padding: 0, 
                        height: 'auto', 
                        minHeight: 'auto',
                        textDecoration: task.completed ? 'line-through' : 'none',
                        color: task.completed ? 'var(--mantine-color-dimmed)' : 'inherit',
                        fontWeight: 500
                    } 
                }}
                style={{ flex: 1 }}
             />
          </Group>

          {/* Combined Action Row with Inline Date Badge */}
          <Group mt="sm" gap="xs">
             <Popover 
                opened={datePickerOpen} 
                onChange={setDatePickerOpen} 
                trapFocus 
                position="bottom-start" 
                withArrow 
                shadow="xl"
                width={300}
             >
                <Popover.Target>
                   <Button 
                      variant={task.dueDate ? "light" : "subtle"} 
                      size="compact-xs" 
                      color={getDateButtonColor()}
                      leftSection={task.dueDate && task.reminderSet ? <Bell size={12} /> : <CalendarIcon size={14} />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDatePickerOpen((o) => !o);
                      }}
                      style={{ textTransform: 'none', fontWeight: 500 }}
                   >
                      {task.dueDate ? formatDate(task.dueDate) : t.addDueDate}
                   </Button>
                </Popover.Target>
                <Popover.Dropdown>
                   <Stack gap="sm">
                       <DatePicker
                          value={task.dueDate ? new Date(task.dueDate) : null}
                          onChange={handleDateSelect}
                          minDate={new Date()}
                          size="sm"
                          fullWidth
                       />
                       <TimeInput
                          ref={timeInputRef}
                          label="Time"
                          leftSection={<Clock size={16} />}
                          value={getTimeString()}
                          onChange={handleTimeChange}
                          onClick={() => timeInputRef.current?.showPicker()}
                       />
                       <Group grow>
                           <Button variant="light" color="gray" onClick={() => {
                               updateTaskDate(null); // Clear
                               setDatePickerOpen(false);
                           }}>
                               Clear
                           </Button>
                           <Button onClick={() => setDatePickerOpen(false)}>
                               Done
                           </Button>
                       </Group>
                   </Stack>
                </Popover.Dropdown>
             </Popover>

             {hasApiKey && !task.completed && (
                 <Button 
                    variant="subtle" 
                    size="compact-xs" 
                    color="violet"
                    leftSection={isAiLoading ? <Loader size={12} color="violet"/> : <Sparkles size={14} />}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleGenerateSubtasks();
                    }}
                    disabled={isAiLoading}
                 >
                    {isAiLoading ? t.thinking : t.aiBreakdown}
                 </Button>
             )}

             <Button 
                variant="subtle" 
                size="compact-xs" 
                color="gray"
                leftSection={isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                }}
             >
                {task.subtasks.length} {t.subtasks}
             </Button>

             <ActionIcon 
                variant="subtle" 
                color="red" 
                size="sm" 
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(task.id);
                }}
                style={{ marginLeft: 'auto' }}
                title={t.delete}
             >
                <Trash2 size={16} />
             </ActionIcon>
          </Group>
        </Box>
      </Group>

      <Collapse in={isExpanded} mt="xs">
          <Box pl={34} pt="xs" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
              {task.subtasks.map(sub => (
                  <Group key={sub.id} gap="xs" mb={4}>
                      <Checkbox 
                         checked={sub.completed}
                         onChange={() => toggleSubtask(sub.id)}
                         size="xs"
                         radius="xs"
                      />
                      <Text 
                        size="sm" 
                        c={sub.completed ? 'dimmed' : undefined} 
                        td={sub.completed ? 'line-through' : undefined}
                      >
                        {sub.title}
                      </Text>
                  </Group>
              ))}
              {task.subtasks.length === 0 && (
                  <Text size="xs" c="dimmed" fs="italic">{t.noSubtasks}</Text>
              )}
          </Box>
      </Collapse>
    </Card>
  );
};

export default TaskItem;