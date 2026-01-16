import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Check, Trash2, Clock, Sparkles, X, AlertTriangle, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Timer } from 'lucide-react';
import { Task, Priority } from '../types';
import { getDayAnalysis } from '../services/geminiService';

// --- Time Utility Functions ---

const parseTime = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

const formatTime = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const parseDuration = (durStr: string): number => {
  if (!durStr) return 0;
  const hoursMatch = durStr.match(/(\d+)\s*h/);
  const minsMatch = durStr.match(/(\d+)\s*m/);
  
  let total = 0;
  if (hoursMatch) total += parseInt(hoursMatch[1]) * 60;
  if (minsMatch) total += parseInt(minsMatch[1]);
  
  if (!hoursMatch && !minsMatch && !isNaN(parseInt(durStr))) {
    total = parseInt(durStr);
  }
  return total;
};

const calculateEndTime = (startStr: string, durationStr: string): string => {
  if (!startStr || !durationStr) return '';
  const startMins = parseTime(startStr);
  const durMins = parseDuration(durationStr);
  if (durMins === 0) return '';
  
  let endMins = startMins + durMins;
  if (endMins >= 24 * 60) endMins -= 24 * 60; 
  
  return formatTime(endMins);
};

// Helper for local date string YYYY-MM-DD
const getToday = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// --- Props Interface ---
interface PlannerProps {
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  onAddTask: (task: Task) => void;
}

const Planner: React.FC<PlannerProps> = ({ tasks, setTasks, onAddTask }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [sortBy, setSortBy] = useState<'time' | 'priority'>('time');
  const [conflictTask, setConflictTask] = useState<Task | null>(null);
  const [currentDate, setCurrentDate] = useState<string>(getToday());

  // Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>(Priority.Medium);
  const [newTaskDuration, setNewTaskDuration] = useState('');
  const [newTaskStart, setNewTaskStart] = useState('');
  const [newTaskEnd, setNewTaskEnd] = useState('');

  // --- Date Navigation ---
  const changeDate = (days: number) => {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + days);
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const newDateStr = `${year}-${month}-${day}`;
      
      setCurrentDate(newDateStr);
      setAiInsight(''); // Reset insight when date changes
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
        setCurrentDate(e.target.value);
        setAiInsight('');
    }
  };

  const filteredTasks = useMemo(() => {
      return tasks.filter(t => t.date === currentDate);
  }, [tasks, currentDate]);

  // --- Auto-Calibrate End Time ---
  useEffect(() => {
    if (newTaskStart && newTaskDuration) {
      const calculatedEnd = calculateEndTime(newTaskStart, newTaskDuration);
      setNewTaskEnd(calculatedEnd);
    }
  }, [newTaskStart, newTaskDuration]);

  // --- Computed Stats ---
  const stats = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter(t => t.completed).length;
    const pendingHigh = filteredTasks.filter(t => !t.completed && t.priority === Priority.High).length;
    
    const totalMinutes = filteredTasks.reduce((acc, t) => acc + parseDuration(t.duration), 0);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const timeOccupied = `${hours}h ${mins > 0 ? `${mins}m` : ''}`;

    return { total, completed, pendingHigh, timeOccupied };
  }, [filteredTasks]);

  // --- Sorting Logic ---
  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      if (sortBy === 'time') {
        return parseTime(a.startTime) - parseTime(b.startTime);
      } else {
        const pMap = { [Priority.High]: 3, [Priority.Medium]: 2, [Priority.Low]: 1 };
        return pMap[b.priority] - pMap[a.priority];
      }
    });
  }, [filteredTasks, sortBy]);

  // --- Free Slots Calculation ---
  const freeSlots = useMemo(() => {
    if (filteredTasks.length === 0) return ["08:00 - 18:00"];

    const timeSorted = [...filteredTasks]
      .sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime));

    const slots: string[] = [];
    let lastEnd = parseTime("08:00");
    const dayEnd = parseTime("22:00"); 

    timeSorted.forEach(task => {
      const start = parseTime(task.startTime);
      const end = parseTime(task.endTime);

      if (start > lastEnd + 15) { 
        slots.push(`${formatTime(lastEnd)} - ${formatTime(start)}`);
      }
      lastEnd = Math.max(lastEnd, end);
    });

    if (dayEnd > lastEnd + 15) {
      slots.push(`${formatTime(lastEnd)} - ${formatTime(dayEnd)}`);
    }

    return slots;
  }, [filteredTasks]);

  // --- Handlers ---

  const checkConflict = (): Task | null => {
    const newStartMins = parseTime(newTaskStart);
    const newEndMins = parseTime(newTaskEnd);

    return filteredTasks.find(t => {
      const tStart = parseTime(t.startTime);
      const tEnd = parseTime(t.endTime);
      return (newStartMins < tEnd && newEndMins > tStart);
    }) || null;
  };

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const conflict = checkConflict();
    if (conflict) {
      setConflictTask(conflict);
    } else {
      finalizeAddTask();
    }
  };

  const finalizeAddTask = () => {
    const task: Task = {
      id: Date.now().toString(),
      title: newTaskTitle,
      priority: newTaskPriority,
      duration: newTaskDuration,
      startTime: newTaskStart,
      endTime: newTaskEnd,
      date: currentDate,
      completed: false,
    };
    onAddTask(task);
    closeModal();
  };

  const closeModal = () => {
    setShowAddForm(false);
    setConflictTask(null);
    resetForm();
  };

  const resetForm = () => {
    setNewTaskTitle('');
    setNewTaskPriority(Priority.Medium);
    setNewTaskDuration('');
    setNewTaskStart('');
    setNewTaskEnd('');
  };

  const toggleComplete = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const toggleSubTask = (taskId: string, subTaskId: string) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId && t.subTasks) {
        return {
          ...t,
          subTasks: t.subTasks.map(st => st.id === subTaskId ? { ...st, completed: !st.completed } : st)
        }
      }
      return t;
    }));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const fetchAiInsight = async () => {
    setLoadingInsight(true);
    const insight = await getDayAnalysis(filteredTasks, currentDate);
    setAiInsight(insight || '');
    setLoadingInsight(false);
  };

  const getPriorityColor = (p: Priority) => {
    switch (p) {
      case Priority.High: return 'bg-rose-50 text-rose-600 border-rose-100';
      case Priority.Medium: return 'bg-amber-50 text-amber-600 border-amber-100';
      case Priority.Low: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  // Check if current view is Today
  const isToday = currentDate === getToday();

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50/30 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col bg-white/80 backdrop-blur-sm border-b border-gray-50 sticky top-0 z-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 md:p-6 pb-2 gap-4">
          <div className="w-full md:w-auto">
            <h1 className="text-xl md:text-2xl font-light text-gray-800">Daily Planner</h1>
            <div className="flex items-center justify-between md:justify-start gap-3 mt-2 w-full">
                {/* Previous Day Button */}
                <button 
                  onClick={() => changeDate(-1)} 
                  className="p-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-indigo-600 shadow-sm transition-all hover:shadow-md active:scale-95"
                  aria-label="Previous day"
                >
                  <ChevronLeft size={18} />
                </button>
                
                {/* Date Picker Container */}
                <div className="relative group flex-1 md:flex-none">
                    {/* Visual Button */}
                    <div className="flex items-center justify-center gap-2 px-5 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 font-medium shadow-sm group-hover:bg-gray-50 group-hover:border-indigo-200 transition-all cursor-pointer">
                        <CalendarIcon size={16} className="text-indigo-500" />
                        <span className="min-w-[5rem] text-center">{isToday ? `Today` : currentDate}</span>
                    </div>
                    {/* Invisible Input Overlay */}
                    <input 
                        type="date" 
                        value={currentDate} 
                        onChange={handleDateSelect}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                </div>

                {/* Next Day Button */}
                <button 
                  onClick={() => changeDate(1)} 
                  className="p-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-indigo-600 shadow-sm transition-all hover:shadow-md active:scale-95"
                  aria-label="Next day"
                >
                  <ChevronRight size={18} />
                </button>
            </div>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
             <button
              onClick={fetchAiInsight}
              disabled={loadingInsight}
              className="flex-1 md:flex-none items-center justify-center gap-2 px-4 py-2 bg-white border border-indigo-100 text-indigo-600 rounded-lg shadow-sm hover:bg-indigo-50 transition-all disabled:opacity-50 text-sm font-medium"
            >
              <Sparkles size={16} />
              {loadingInsight ? 'Analyzing...' : 'Insights'}
            </button>
            <button
              onClick={() => setShowAddForm(true)}
              className="flex-1 md:flex-none items-center justify-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg shadow-lg shadow-gray-200 hover:bg-gray-800 hover:shadow-xl transition-all text-sm font-medium"
            >
              <Plus size={16} /> <span className="hidden md:inline">New Task</span><span className="md:hidden">Add</span>
            </button>
          </div>
        </div>

        {/* Summarizer Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 md:px-6 py-4 overflow-x-auto">
           <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)] min-w-[100px]">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Total</p>
              <p className="text-xl font-light text-gray-800 mt-1">{stats.total}</p>
           </div>
           <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)] min-w-[100px]">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Done</p>
              <div className="flex items-center gap-2 mt-1">
                 <p className="text-xl font-light text-gray-800">{stats.completed}</p>
                 {stats.total > 0 && <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">{Math.round((stats.completed/stats.total)*100)}%</span>}
              </div>
           </div>
           <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)] min-w-[100px]">
              <p className="text-[10px] text-rose-500 uppercase tracking-wider font-semibold">Priority</p>
              <p className="text-xl font-light text-rose-600 mt-1">{stats.pendingHigh}</p>
           </div>
           <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)] min-w-[100px]">
              <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Hours</p>
              <p className="text-xl font-light text-indigo-600 mt-1">{stats.timeOccupied}</p>
           </div>
        </div>
      </div>

      {/* AI Insight Box */}
      {aiInsight && (
        <div className="mx-4 md:mx-6 mt-4 p-5 bg-indigo-50/50 border border-indigo-100 rounded-xl relative animate-slide-up">
           <button onClick={() => setAiInsight('')} className="absolute top-3 right-3 text-indigo-300 hover:text-indigo-500 transition-colors">
              <X size={14} />
           </button>
           <div className="flex gap-4">
             <div className="mt-1 flex-shrink-0"><Sparkles className="text-indigo-500" size={18}/></div>
             <div>
               <h3 className="font-medium text-indigo-900 mb-1 text-sm">Focus for Today</h3>
               <p className="text-indigo-900/80 text-sm font-light leading-relaxed">{aiInsight}</p>
             </div>
           </div>
        </div>
      )}

      {/* Sorting Toolbar */}
      <div className="px-4 md:px-6 mt-6 flex justify-between items-center">
         <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Timeline</h2>
         <div className="flex items-center bg-white rounded-lg p-1 border border-gray-100 shadow-sm">
            <button 
              onClick={() => setSortBy('time')}
              className={`px-3 py-1 text-xs rounded-md transition-all ${sortBy === 'time' ? 'bg-gray-100 text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Time
            </button>
            <button 
              onClick={() => setSortBy('priority')}
              className={`px-3 py-1 text-xs rounded-md transition-all ${sortBy === 'priority' ? 'bg-gray-100 text-gray-800 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Priority
            </button>
         </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6 relative">
        <div className="space-y-3 max-w-4xl mx-auto">
          {filteredTasks.length === 0 && (
             <div className="text-center py-20 text-gray-400 font-light">
                <p>No tasks scheduled for {isToday ? 'today' : currentDate}.</p>
             </div>
          )}

          {sortedTasks.map((task) => (
            <div key={task.id} className="animate-slide-up">
                <div
                className={`group flex flex-col p-4 bg-white rounded-xl border transition-all duration-200 ${
                    task.completed ? 'border-gray-50 bg-gray-50/50' : 'border-gray-100 hover:border-indigo-100 hover:shadow-sm'
                }`}
                >
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => toggleComplete(task.id)}
                        className={`flex-shrink-0 w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-200 ${
                        task.completed ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300 hover:border-indigo-400'
                        }`}
                    >
                        {task.completed && <Check size={12} className="text-white" />}
                    </button>

                    <div className="flex-1 min-w-0">
                        <h3 className={`font-normal text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-900'} truncate`}>
                        {task.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-gray-500 font-light">
                        {(task.startTime || task.endTime) && (
                            <span className="flex items-center gap-1">
                            <Clock size={10} /> {task.startTime} - {task.endTime}
                            </span>
                        )}
                        {task.duration && <span>{task.duration}</span>}
                        {task.isHabit && <span className="bg-indigo-50 text-indigo-600 px-1.5 rounded text-[9px] uppercase tracking-wider font-bold">Habit</span>}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                        </span>
                        <button
                        onClick={() => deleteTask(task.id)}
                        className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors md:opacity-0 md:group-hover:opacity-100 opacity-100"
                        >
                        <Trash2 size={14} />
                        </button>
                    </div>
                </div>
                
                {/* Subtasks view */}
                {task.subTasks && task.subTasks.length > 0 && (
                    <div className="mt-3 ml-8 pl-3 border-l-2 border-gray-100 space-y-2">
                        {task.subTasks.map(st => (
                            <div key={st.id} className="flex items-center gap-2">
                                <button 
                                    onClick={() => toggleSubTask(task.id, st.id)}
                                    className={`flex-shrink-0 w-3 h-3 rounded-full border flex items-center justify-center ${st.completed ? 'bg-indigo-400 border-indigo-400' : 'border-gray-300'}`}
                                >
                                    {st.completed && <Check size={8} className="text-white"/>}
                                </button>
                                <span className={`text-xs ${st.completed ? 'text-gray-400 line-through' : 'text-gray-600'} truncate`}>{st.title}</span>
                            </div>
                        ))}
                    </div>
                )}
                </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
          
          {conflictTask ? (
             <div className="bg-white rounded-2xl shadow-2xl shadow-red-200/50 w-full max-w-sm overflow-hidden border border-red-100 animate-slide-up p-6 text-center">
                <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="text-red-500" size={24} />
                </div>
                <h3 className="text-lg font-medium text-gray-800 mb-2">Schedule Conflict</h3>
                <p className="text-sm text-gray-600 mb-6">
                  This overlaps with <span className="font-semibold text-gray-800">"{conflictTask.title}"</span> ({conflictTask.startTime} - {conflictTask.endTime}).
                  <br/>Do you want to add it anyway?
                </p>
                <div className="flex gap-3">
                   <button
                     onClick={() => setConflictTask(null)}
                     className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-sm"
                   >
                     Cancel
                   </button>
                   <button
                     onClick={finalizeAddTask}
                     className="flex-1 px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 shadow-md shadow-red-200 transition-all text-sm"
                   >
                     Add Anyway
                   </button>
                </div>
             </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-2xl shadow-gray-200/50 w-full max-w-md overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50 sticky top-0 z-10">
                <h2 className="text-lg font-light text-gray-800">Add New Task</h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-3">
                  <form onSubmit={handlePreSubmit} className="p-6 space-y-5 md:col-span-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Task Name</label>
                      <input
                        type="text"
                        required
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        className="w-full px-0 py-2 border-b border-gray-300 focus:border-indigo-600 outline-none transition-colors text-gray-900 placeholder-gray-500 text-lg font-normal bg-transparent"
                        placeholder="What needs to be done?"
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Duration</label>
                        <input
                          type="text"
                          required
                          value={newTaskDuration}
                          onChange={(e) => setNewTaskDuration(e.target.value)}
                          placeholder="e.g. 30m, 1.5h"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-indigo-600 outline-none text-sm text-gray-900 placeholder-gray-500 bg-white"
                        />
                      </div>
                       <div>
                         <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Priority</label>
                         <select
                           value={newTaskPriority}
                           onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                           className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-indigo-600 outline-none bg-white text-sm text-gray-900"
                         >
                           {Object.values(Priority).map(p => (
                             <option key={p} value={p}>{p}</option>
                           ))}
                         </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Start</label>
                          <input
                            type="time"
                            required
                            value={newTaskStart}
                            onChange={(e) => setNewTaskStart(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-indigo-600 outline-none text-sm text-gray-900 bg-white [color-scheme:light]"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">End (Auto)</label>
                          <input
                            type="time"
                            value={newTaskEnd}
                            readOnly
                            className="w-full px-3 py-2 border border-gray-200 bg-gray-100 rounded-lg outline-none text-sm text-gray-500 cursor-not-allowed"
                          />
                      </div>
                    </div>

                    <div className="pt-6 flex gap-3">
                      <button
                        type="button"
                        onClick={closeModal}
                        className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 shadow-lg shadow-gray-200 transition-all text-sm font-semibold"
                      >
                        Save Task
                      </button>
                    </div>
                  </form>

                  {/* Free Slots Sidebar - Hidden on mobile to save space or could be accordion */}
                  <div className="bg-gray-50 border-t md:border-t-0 md:border-l border-gray-200 p-5 hidden md:block">
                     <div className="flex items-center gap-2 mb-4">
                       <Clock size={14} className="text-indigo-600" />
                       <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide">Available Slots</h3>
                     </div>
                     <div className="space-y-2">
                       {freeSlots.length > 0 ? (
                         freeSlots.map((slot, idx) => (
                           <div key={idx} className="bg-white border border-gray-200 px-3 py-2 rounded-lg text-xs text-gray-700 text-center shadow-sm">
                             {slot}
                           </div>
                         ))
                       ) : (
                         <p className="text-xs text-gray-500 text-center italic">No free blocks found</p>
                       )}
                     </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Planner;