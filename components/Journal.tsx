import React, { useState, useMemo } from 'react';
import { 
    Plus, ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
    X, Check, Zap, AlertCircle, Moon, Activity, Star,
    Smile, Frown, Meh, ArrowDown, Clock, Brain, Coffee, Trash2
} from 'lucide-react';
import { Task, JournalEntry, SkippedTaskLog, JournalEntryItem } from '../types';

interface JournalProps {
  tasks: Task[];
  journalEntries: Record<string, JournalEntry>;
  onUpdateEntry: (entry: JournalEntry) => void;
}

// Helpers
const getToday = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const parseTime = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

// Analysis Categories for skipping tasks
const SKIP_CATEGORIES = [
    { id: 'time', label: 'Ran out of time / Overbooked', icon: Clock },
    { id: 'procrastination', label: 'Procrastination / Avoidance', icon: Brain },
    { id: 'energy', label: 'Low Energy / Tired', icon: Coffee },
    { id: 'distraction', label: 'Distracted', icon: Zap },
    { id: 'external', label: 'Unexpected Event / Emergency', icon: AlertCircle },
    { id: 'forgot', label: 'Simply Forgot', icon: Moon },
    { id: 'other', label: 'Other', icon: Star },
];

const Journal: React.FC<JournalProps> = ({ tasks, journalEntries, onUpdateEntry }) => {
  const [currentDate, setCurrentDate] = useState(getToday());
  
  // -- Modal States --
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showRecapWizard, setShowRecapWizard] = useState(false);

  // -- New Entry Form State --
  const [entryTitle, setEntryTitle] = useState('');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryMood, setEntryMood] = useState('🙂');
  const [entryEnergy, setEntryEnergy] = useState<'Low' | 'Medium' | 'High'>('Medium');

  // -- Recap Wizard State --
  const [recapStep, setRecapStep] = useState(1);
  const [recapSummary, setRecapSummary] = useState('');
  const [recapRating, setRecapRating] = useState(5);
  const [metricSleep, setMetricSleep] = useState(3);
  const [metricStress, setMetricStress] = useState(3);
  const [metricFocus, setMetricFocus] = useState(3);
  const [skippedReasons, setSkippedReasons] = useState<Record<string, string>>({});
  const [skippedCategories, setSkippedCategories] = useState<Record<string, string>>({});

  // -- Current Entry Data (or default) --
  const entry = useMemo(() => {
    return journalEntries[currentDate] || { 
        date: currentDate, 
        isRecapCompleted: false, 
        entries: [] 
    };
  }, [journalEntries, currentDate]);

  // -- Derived Data: Tasks --
  const dayTasks = useMemo(() => tasks.filter(t => t.date === currentDate), [tasks, currentDate]);

  // Identify missed tasks (Logic: today + time passed OR past date + incomplete)
  const missedTasks = useMemo(() => {
    const today = getToday();
    const isToday = currentDate === today;
    const isPast = currentDate < today;

    if (!isToday && !isPast) return []; // Future dates don't have missed tasks yet

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return dayTasks.filter(t => {
      if (t.completed) return false;
      
      // If task has no time set, only count as missed if the day is fully past.
      if (!t.endTime) return isPast; 
      
      const endMinutes = parseTime(t.endTime);
      
      // If it's a past date, it's missed regardless of time
      if (isPast) return true; 
      
      // If it's today, check if time has passed
      return currentMinutes > endMinutes; 
    });
  }, [dayTasks, currentDate]); 


  // -- Handlers: Navigation --
  const changeDate = (days: number) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + days);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setCurrentDate(`${year}-${month}-${day}`);
    setShowEntryModal(false);
    setShowRecapWizard(false);
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
     if(e.target.value) setCurrentDate(e.target.value);
  };

  // -- Handlers: New Entry --
  const handleSaveEntry = (e: React.FormEvent) => {
      e.preventDefault();
      if (!entryTitle.trim()) return;

      const newEntryItem: JournalEntryItem = {
          id: Date.now().toString(),
          timestamp: formatTime(new Date()),
          title: entryTitle,
          description: entryDesc,
          mood: entryMood,
          energy: entryEnergy
      };

      const updatedEntry = {
          ...entry,
          entries: [...entry.entries, newEntryItem]
      };
      
      onUpdateEntry(updatedEntry);
      setShowEntryModal(false);
      
      // Reset Form
      setEntryTitle('');
      setEntryDesc('');
      setEntryMood('🙂');
      setEntryEnergy('Medium');
  };

  const handleDeleteEntryItem = (itemId: string) => {
      if (window.confirm("Are you sure you want to delete this entry?")) {
          const updatedEntries = entry.entries.filter(i => i.id !== itemId);
          onUpdateEntry({
              ...entry,
              entries: updatedEntries
          });
      }
  };

  // -- Handlers: Recap --
  const openRecap = () => {
      setRecapStep(1);
      // Pre-fill if editing
      if (entry.isRecapCompleted) {
          setRecapSummary(entry.daySummary || '');
          setRecapRating(entry.overallRating || 5);
          setMetricSleep(entry.sleepQuality || 3);
          setMetricStress(entry.stressLevel || 3);
          setMetricFocus(entry.focusLevel || 3);
          
          // Hydrate skipped info from saved log
          if (entry.skippedTasks) {
              const reasons: Record<string, string> = {};
              const cats: Record<string, string> = {};
              entry.skippedTasks.forEach(log => {
                  reasons[log.taskId] = log.reason;
                  cats[log.taskId] = log.category;
              });
              setSkippedReasons(reasons);
              setSkippedCategories(cats);
          }
      } else {
          setRecapSummary('');
          setRecapRating(5);
          setMetricSleep(3);
          setMetricStress(3);
          setMetricFocus(3);
          setSkippedReasons({});
          setSkippedCategories({});
      }
      setShowRecapWizard(true);
  };

  const finishRecap = () => {
      const skippedLog: SkippedTaskLog[] = missedTasks.map(t => ({
          taskId: t.id,
          taskTitle: t.title,
          reason: skippedReasons[t.id] || '',
          category: skippedCategories[t.id] || 'Other'
      }));

      const updatedEntry: JournalEntry = {
          ...entry,
          isRecapCompleted: true,
          daySummary: recapSummary,
          overallRating: recapRating,
          sleepQuality: metricSleep,
          stressLevel: metricStress,
          focusLevel: metricFocus,
          skippedTasks: skippedLog
      };

      onUpdateEntry(updatedEntry);
      setShowRecapWizard(false);
  };

  // -- Renderers --

  const getEnergyColor = (e: string) => {
      switch(e) {
          case 'High': return 'text-green-600 bg-green-50 border-green-200';
          case 'Medium': return 'text-amber-600 bg-amber-50 border-amber-200';
          case 'Low': return 'text-red-600 bg-red-50 border-red-200';
          default: return 'text-gray-600';
      }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50/30 overflow-hidden relative">
      
      {/* HEADER */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-50 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sticky top-0 z-10">
          <div>
              <h1 className="text-xl md:text-2xl font-light text-gray-800">Journal & Reflect</h1>
              <p className="text-sm text-gray-500 font-light">Document your journey.</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
                <button onClick={() => changeDate(-1)} className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600"><ChevronLeft size={18} /></button>
                <div className="relative group flex-1 md:flex-none">
                    <div className="flex items-center justify-center gap-2 px-5 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 font-medium shadow-sm cursor-pointer hover:border-indigo-200 transition-all">
                        <CalendarIcon size={16} className="text-indigo-500" />
                        <span className="min-w-[6rem] text-center">{currentDate === getToday() ? 'Today' : currentDate}</span>
                    </div>
                    <input type="date" value={currentDate} onChange={handleDateSelect} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
                </div>
                <button onClick={() => changeDate(1)} className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600"><ChevronRight size={18} /></button>
          </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth pb-24 md:pb-6">
          <div className="max-w-3xl mx-auto space-y-12">
              
              {/* SECTION 1: ENTRIES FEED */}
              <section className="space-y-6">
                   <div className="flex justify-between items-center">
                       <h2 className="text-lg font-light text-gray-800">Daily Entries</h2>
                       <button 
                         onClick={() => setShowEntryModal(true)}
                         className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg shadow-lg hover:bg-gray-800 transition-all text-sm font-medium"
                       >
                           <Plus size={16} /> <span className="hidden md:inline">New Entry</span><span className="md:hidden">Add</span>
                       </button>
                   </div>

                   {entry.entries.length === 0 ? (
                       <div className="p-10 border border-dashed border-gray-200 rounded-2xl text-center bg-white/50">
                           <p className="text-gray-400 text-sm">No entries yet. Write down your thoughts.</p>
                       </div>
                   ) : (
                       <div className="space-y-6">
                           {[...entry.entries].reverse().map(item => (
                               <div key={item.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm animate-slide-up group">
                                   <div className="flex justify-between items-start mb-4">
                                       <div className="flex items-center gap-3">
                                           <div className="text-2xl p-2 bg-gray-50 rounded-xl">{item.mood}</div>
                                           <div>
                                               <h3 className="font-semibold text-gray-800 text-lg">{item.title}</h3>
                                               <span className="text-xs text-gray-400">{item.timestamp}</span>
                                           </div>
                                       </div>
                                       <div className="flex items-center gap-2">
                                            <div className={`px-2 py-1 rounded-lg text-xs font-medium border ${getEnergyColor(item.energy)}`}>
                                                ⚡ {item.energy} Energy
                                            </div>
                                            <button 
                                                onClick={() => handleDeleteEntryItem(item.id)}
                                                className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100"
                                                title="Delete Entry"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                       </div>
                                   </div>
                                   <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{item.description}</p>
                               </div>
                           ))}
                       </div>
                   )}
              </section>

              {/* SECTION 2: DAY SUMMARY (STACKED BELOW) */}
              <section className="border-t border-gray-200 pt-10">
                  <div className="mb-6">
                      <h2 className="text-lg font-light text-gray-800">Day Overview</h2>
                      <p className="text-sm text-gray-500">Close your day with a summary and metrics.</p>
                  </div>

                  {entry.isRecapCompleted ? (
                      <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden animate-fade-in">
                          <div className="relative z-10">
                              <div className="flex justify-between items-start mb-8">
                                  <div>
                                      <p className="text-indigo-200 text-xs font-bold uppercase tracking-widest">Recap Complete</p>
                                      <div className="flex items-baseline gap-2 mt-1">
                                          <h2 className="text-3xl font-semibold">Day Rating</h2>
                                          <span className="text-3xl font-bold text-yellow-400">{entry.overallRating}<span className="text-lg text-indigo-300">/10</span></span>
                                      </div>
                                  </div>
                                  <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                                      <Check size={24} className="text-green-300" />
                                  </div>
                              </div>

                              <div className="bg-black/20 rounded-xl p-6 mb-6">
                                  <span className="text-xs text-indigo-200 uppercase font-bold block mb-2">Summary</span>
                                  <p className="text-lg font-medium leading-relaxed italic opacity-90">
                                      "{entry.daySummary}"
                                  </p>
                              </div>

                              <div className="grid grid-cols-3 gap-4 mb-6">
                                  <div className="bg-white/10 p-4 rounded-xl text-center">
                                      <Moon size={20} className="mx-auto mb-2 text-indigo-200"/>
                                      <span className="text-xl block font-bold">{entry.sleepQuality}/5</span>
                                      <span className="text-xs uppercase opacity-60">Sleep</span>
                                  </div>
                                  <div className="bg-white/10 p-4 rounded-xl text-center">
                                      <Activity size={20} className="mx-auto mb-2 text-indigo-200"/>
                                      <span className="text-xl block font-bold">{entry.stressLevel}/5</span>
                                      <span className="text-xs uppercase opacity-60">Stress</span>
                                  </div>
                                  <div className="bg-white/10 p-4 rounded-xl text-center">
                                      <Zap size={20} className="mx-auto mb-2 text-indigo-200"/>
                                      <span className="text-xl block font-bold">{entry.focusLevel}/5</span>
                                      <span className="text-xs uppercase opacity-60">Focus</span>
                                  </div>
                              </div>

                              <button 
                                onClick={openRecap}
                                className="w-full py-3 bg-white text-indigo-900 rounded-xl text-sm font-bold hover:bg-indigo-50 transition-colors shadow-lg"
                              >
                                  Edit Recap
                              </button>
                          </div>
                      </div>
                  ) : (
                      <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm text-center">
                          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                              <Star size={24} />
                          </div>
                          <h3 className="text-xl font-medium text-gray-800 mb-2">Ready to wrap up?</h3>
                          <p className="text-gray-500 mb-8 max-w-md mx-auto">
                              Take a moment to rate your day, track your wellness metrics, and explain any unfinished tasks.
                          </p>
                          <button 
                            onClick={openRecap}
                            className="w-full max-w-md mx-auto py-4 bg-gray-900 text-white rounded-2xl hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 flex items-center justify-center gap-2 font-medium"
                          >
                              Start Day Overview
                          </button>
                      </div>
                  )}

                  {/* Accountability Log Display (Only if tasks were missed & logged) */}
                  {entry.skippedTasks && entry.skippedTasks.length > 0 && (
                      <div className="mt-6 bg-white p-6 rounded-2xl border border-red-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-4">
                              <AlertCircle className="text-red-500" size={18} />
                              <h3 className="text-sm font-bold text-red-500 uppercase tracking-wide">Unfinished Tasks Log</h3>
                          </div>
                          <div className="space-y-4">
                              {entry.skippedTasks.map((log, i) => (
                                  <div key={i} className="flex justify-between items-start text-sm p-3 bg-red-50/50 rounded-lg">
                                      <div>
                                         <span className="font-medium text-gray-800 block">{log.taskTitle}</span>
                                         {log.category && (
                                             <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-white border border-red-100 text-red-600">
                                                 {SKIP_CATEGORIES.find(c => c.id === log.category)?.label || log.category}
                                             </span>
                                         )}
                                      </div>
                                      <span className="text-gray-500 italic max-w-[50%] text-right">{log.reason}</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}
              </section>
          </div>
      </div>

      {/* --- ENTRY MODAL --- */}
      {showEntryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                  <div className="p-5 border-b border-gray-50 flex justify-between items-center sticky top-0 z-10 bg-white">
                      <h2 className="text-lg font-light text-gray-800">New Journal Entry</h2>
                      <button onClick={() => setShowEntryModal(false)}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                      <form onSubmit={handleSaveEntry} className="p-6 space-y-5">
                          <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">Title</label>
                              <input 
                                type="text" required value={entryTitle} onChange={e => setEntryTitle(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-indigo-500 text-gray-900 bg-white"
                                placeholder="Brief headline..."
                              />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">Description</label>
                              <textarea 
                                required value={entryDesc} onChange={e => setEntryDesc(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-indigo-500 text-gray-900 bg-white"
                                rows={4}
                                placeholder="What's on your mind?"
                              />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">Mood</label>
                                  <select 
                                    value={entryMood} onChange={e => setEntryMood(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none bg-white text-gray-900"
                                  >
                                      <option value="🤩">🤩 Amazing</option>
                                      <option value="🙂">🙂 Good</option>
                                      <option value="😐">😐 Okay</option>
                                      <option value="😕">😕 Tough</option>
                                      <option value="😫">😫 Bad</option>
                                  </select>
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">Energy</label>
                                  <div className="flex gap-2">
                                      {(['Low', 'Medium', 'High'] as const).map(lvl => (
                                          <button
                                            key={lvl}
                                            type="button"
                                            onClick={() => setEntryEnergy(lvl)}
                                            className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${entryEnergy === lvl ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-gray-200 text-gray-500'}`}
                                          >
                                              {lvl}
                                          </button>
                                      ))}
                                  </div>
                              </div>
                          </div>
                          <button type="submit" className="w-full py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors">Save Entry</button>
                      </form>
                  </div>
              </div>
          </div>
      )}

      {/* --- RECAP WIZARD --- */}
      {showRecapWizard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-md p-4 animate-fade-in">
              <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden relative min-h-[500px] max-h-[90vh]">
                  <button onClick={() => setShowRecapWizard(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 z-10"><X size={24}/></button>

                  {/* Wizard Header */}
                  <div className="p-8 pb-0">
                      <h2 className="text-2xl font-light text-gray-800">
                          {recapStep === 1 ? 'Day Overview' : recapStep === 2 ? 'Wellness Check' : 'Accountability'}
                      </h2>
                      <div className="w-full h-1 bg-gray-100 mt-4 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${(recapStep/3)*100}%` }} />
                      </div>
                  </div>

                  {/* Wizard Content */}
                  <div className="flex-1 p-8 overflow-y-auto">
                      
                      {recapStep === 1 && (
                          <div className="space-y-6 animate-slide-up">
                              <div>
                                  <label className="block text-sm font-bold text-gray-500 mb-2">Overall Rating (1-10)</label>
                                  <input 
                                    type="range" min="1" max="10" 
                                    value={recapRating} onChange={e => setRecapRating(parseInt(e.target.value))}
                                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                  />
                                  <div className="flex justify-between text-xs text-gray-400 mt-2">
                                      <span>1 - Terrible</span>
                                      <span className="font-bold text-indigo-600 text-lg">{recapRating}</span>
                                      <span>10 - Perfect</span>
                                  </div>
                              </div>
                              <div>
                                  <label className="block text-sm font-bold text-gray-500 mb-2">Summary</label>
                                  <textarea 
                                    value={recapSummary} onChange={e => setRecapSummary(e.target.value)}
                                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-gray-900 placeholder-gray-400"
                                    rows={4}
                                    placeholder="Summarize your day in a few sentences..."
                                  />
                              </div>
                          </div>
                      )}

                      {recapStep === 2 && (
                          <div className="space-y-8 animate-slide-up">
                              <p className="text-gray-500 text-sm">Rate the following on a scale of 1 to 5.</p>
                              
                              {[
                                  { label: 'Sleep Quality', icon: Moon, val: metricSleep, set: setMetricSleep },
                                  { label: 'Stress Level', icon: Activity, val: metricStress, set: setMetricStress },
                                  { label: 'Focus Level', icon: Zap, val: metricFocus, set: setMetricFocus },
                              ].map(m => (
                                  <div key={m.label}>
                                      <div className="flex items-center gap-2 mb-2">
                                          <m.icon size={16} className="text-indigo-500"/>
                                          <span className="font-medium text-gray-700">{m.label}</span>
                                      </div>
                                      <div className="flex gap-2">
                                          {[1,2,3,4,5].map(n => (
                                              <button
                                                key={n}
                                                onClick={() => m.set(n)}
                                                className={`flex-1 py-3 rounded-lg border text-sm font-medium transition-all ${m.val === n ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                              >
                                                  {n}
                                              </button>
                                          ))}
                                      </div>
                                  </div>
                              ))}
                          </div>
                      )}

                      {recapStep === 3 && (
                          <div className="animate-slide-up">
                              {missedTasks.length === 0 ? (
                                  <div className="text-center py-10">
                                      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                          <Check size={32} />
                                      </div>
                                      <h3 className="text-lg font-medium text-gray-800">All Tasks Completed!</h3>
                                      <p className="text-gray-500 text-sm mt-2">You crushed it today. No pending tasks found.</p>
                                  </div>
                              ) : (
                                  <div className="space-y-6">
                                      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                                          <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18}/>
                                          <div>
                                              <p className="text-amber-900 font-medium text-sm">Unfinished Business</p>
                                              <p className="text-amber-800/70 text-xs mt-1">We found tasks that weren't marked complete. Let's analyze why to improve next time.</p>
                                          </div>
                                      </div>
                                      
                                      <div className="space-y-6">
                                          {missedTasks.map(task => (
                                              <div key={task.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                                                  <div className="flex justify-between mb-4">
                                                      <span className="font-semibold text-gray-800 text-sm">{task.title}</span>
                                                      <span className="text-xs text-gray-400">{task.startTime} - {task.endTime}</span>
                                                  </div>
                                                  
                                                  <div className="space-y-3">
                                                      <div>
                                                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Root Cause</label>
                                                          <select 
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 outline-none focus:border-indigo-500"
                                                            value={skippedCategories[task.id] || ''}
                                                            onChange={e => setSkippedCategories({...skippedCategories, [task.id]: e.target.value})}
                                                          >
                                                              <option value="" disabled>Select a reason...</option>
                                                              {SKIP_CATEGORIES.map(cat => (
                                                                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                                                              ))}
                                                          </select>
                                                      </div>
                                                      <div>
                                                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Details</label>
                                                          <input 
                                                            type="text"
                                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-indigo-500 text-gray-800 placeholder-gray-400"
                                                            placeholder="Any specific notes?"
                                                            value={skippedReasons[task.id] || ''}
                                                            onChange={e => setSkippedReasons({...skippedReasons, [task.id]: e.target.value})}
                                                          />
                                                      </div>
                                                  </div>
                                              </div>
                                          ))}
                                      </div>
                                  </div>
                              )}
                          </div>
                      )}

                  </div>

                  {/* Wizard Footer */}
                  <div className="p-8 border-t border-gray-50 flex justify-between">
                      <button 
                        onClick={() => setRecapStep(s => Math.max(1, s-1))}
                        disabled={recapStep === 1}
                        className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      >
                          Back
                      </button>
                      
                      {recapStep < 3 ? (
                          <button 
                            onClick={() => setRecapStep(s => s+1)}
                            className="px-6 py-2 bg-gray-900 text-white rounded-xl hover:bg-gray-800"
                          >
                              Next
                          </button>
                      ) : (
                          <button 
                            onClick={finishRecap}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                          >
                              Complete Recap
                          </button>
                      )}
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default Journal;