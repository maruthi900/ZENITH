import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Calendar, BookOpen, User, Map as MapIcon, Target } from 'lucide-react';
import Planner from './components/Planner';
import Plan from './components/Plan';
import Journal from './components/Journal';
import { Dashboard } from './components/Dashboard';
import { View, Task, Priority, Habit, JournalEntry, DailyFoodLog, NutritionGoals, Transaction, FinancialGoals } from './types';

// Helper for local date string YYYY-MM-DD
const getToday = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

function App() {
  const [currentView, setCurrentView] = useState<View>('planner');
  
  // --- CORE DATA STATE ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [journalEntries, setJournalEntries] = useState<Record<string, JournalEntry>>({});

  // --- LIFTED FINANCE STATE ---
  const [financeGoals, setFinanceGoals] = useState<FinancialGoals>({
      monthlyBudget: 3000,
      savingsGoal: 500,
      currency: '₹'
  });
  const [transactions, setTransactions] = useState<Transaction[]>([
      { id: '1', type: 'income', amount: 4500, category: 'Salary', description: 'Monthly Paycheck', date: getToday() },
      { id: '2', type: 'expense', amount: 1200, category: 'Housing', description: 'Rent', date: getToday() },
      { id: '3', type: 'expense', amount: 150, category: 'Food & Dining', description: 'Grocery Haul', date: getToday() },
      { id: '4', type: 'expense', amount: 45, category: 'Transportation', description: 'Gas', date: getToday() },
  ]);

  // --- LIFTED NUTRITION STATE (History Supported) ---
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals>({
      calories: 2000,
      protein: 150,
      carbs: 200,
      fats: 65
  });
  
  // Changed from single day object to Record<date, DailyFoodLog>
  const [foodLogs, setFoodLogs] = useState<Record<string, DailyFoodLog>>({
      [getToday()]: {
          date: getToday(),
          breakfast: [],
          lunch: [],
          dinner: [],
          snacks: []
      }
  });

  const handleUpdateFoodLog = (date: string, log: DailyFoodLog) => {
      setFoodLogs(prev => ({
          ...prev,
          [date]: log
      }));
  };

  // Initial Data
  useEffect(() => {
    const today = getToday();
    setTasks([
      { id: '1', title: 'Morning Meditation', priority: Priority.High, duration: '15m', startTime: '07:00', endTime: '07:15', date: today, completed: true },
      { id: '2', title: 'Deep Work: Project Zenith', priority: Priority.High, duration: '2h', startTime: '09:00', endTime: '11:00', date: today, completed: false },
      { id: '3', title: 'Team Sync', priority: Priority.Medium, duration: '30m', startTime: '13:00', endTime: '13:30', date: today, completed: false },
    ]);
  }, []);

  const addTask = (newTask: Task) => {
    setTasks(prev => [...prev, newTask]);
  };

  const updateTasks = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
  };

  const handleUpdateJournal = (entry: JournalEntry) => {
      setJournalEntries(prev => ({
          ...prev,
          [entry.date]: entry
      }));
  };

  // Helper to calculate end time
  const getEndTime = (start: string, durationStr: string) => {
      const durationMins = parseInt(durationStr) || 30; 
      const [h, m] = start.split(':').map(Number);
      const startMins = (h * 60) + m;
      const endMins = startMins + durationMins;
      const endH = Math.floor(endMins / 60);
      const endM = endMins % 60;
      return `${endH.toString().padStart(2,'0')}:${endM.toString().padStart(2,'0')}`;
  };

  // Helper to create a task object from a habit
  const createHabitTask = (habit: Habit, dateStr: string): Task => ({
      id: Date.now().toString() + Math.random().toString(),
      title: habit.name,
      priority: Priority.Medium,
      duration: habit.duration,
      startTime: habit.timeSlot,
      endTime: getEndTime(habit.timeSlot, habit.duration),
      date: dateStr,
      completed: false,
      isHabit: true,
      habitId: habit.id,
      subTasks: habit.subTasks.map(st => ({...st}))
  });

  const addHabit = (newHabit: Habit) => {
    setHabits(prev => [...prev, newHabit]);

    const start = new Date(newHabit.startDate);
    const end = new Date(newHabit.endDate);
    const createdTasks: Task[] = [];
    
    let currentDate = new Date(start);
    // Safety check to prevent infinite loops if dates are bad
    if (isNaN(currentDate.getTime()) || isNaN(end.getTime())) return;

    while (currentDate <= end) {
         const year = currentDate.getFullYear();
         const month = String(currentDate.getMonth() + 1).padStart(2, '0');
         const day = String(currentDate.getDate()).padStart(2, '0');
         const dateStr = `${year}-${month}-${day}`;
         
         createdTasks.push(createHabitTask(newHabit, dateStr));

         // Increment based on frequency
         if (newHabit.frequency === 'Weekly') {
             currentDate.setDate(currentDate.getDate() + 7);
         } else if (newHabit.frequency === 'Monthly') {
             currentDate.setMonth(currentDate.getMonth() + 1);
         } else {
             // Default Daily
             currentDate.setDate(currentDate.getDate() + 1);
         }
    }
    setTasks(prev => [...prev, ...createdTasks]);
  };

  const editHabit = (updatedHabit: Habit) => {
    setHabits(prev => prev.map(h => h.id === updatedHabit.id ? updatedHabit : h));

    const today = getToday();

    setTasks(prev => {
        // 1. Filter existing tasks
        const keptTasks = prev.filter(t => {
            if (t.habitId !== updatedHabit.id) return true; // Keep other tasks
            if (t.date < today) return true; // Keep past tasks for history
            
            // For today's task, we keep it IF the user is just editing details (name/time)
            // But if the schedule changed so that today is no longer valid, we might want to remove it?
            if (t.date === today) return true;
            
            return false; // Remove future tasks (tomorrow onwards) to be regenerated
        });

        // 2. Update today's task if it exists (assuming it was kept)
        const updatedKeptTasks = keptTasks.map(t => {
            if (t.habitId === updatedHabit.id && t.date === today) {
                 // Check if today is still within the new Valid Range
                 if (today >= updatedHabit.startDate && today <= updatedHabit.endDate) {
                     return {
                        ...t,
                        title: updatedHabit.name,
                        duration: updatedHabit.duration,
                        startTime: updatedHabit.timeSlot,
                        endTime: getEndTime(updatedHabit.timeSlot, updatedHabit.duration),
                        subTasks: updatedHabit.subTasks.map(st => ({...st})) 
                     };
                 }
                 return t;
            }
            return t;
        });

        // 3. Generate new future tasks
        const newTasks: Task[] = [];
        const start = new Date(updatedHabit.startDate);
        const end = new Date(updatedHabit.endDate);
        
        let currentDate = new Date(start);
        if (isNaN(currentDate.getTime()) || isNaN(end.getTime())) return updatedKeptTasks;

        while (currentDate <= end) {
            const year = currentDate.getFullYear();
            const month = String(currentDate.getMonth() + 1).padStart(2, '0');
            const day = String(currentDate.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;

            // Increment for next loop iteration at the end, but use current dateStr now
            const nextDate = new Date(currentDate); // clone for increment
             if (updatedHabit.frequency === 'Weekly') {
                 nextDate.setDate(nextDate.getDate() + 7);
             } else if (updatedHabit.frequency === 'Monthly') {
                 nextDate.setMonth(nextDate.getMonth() + 1);
             } else {
                 nextDate.setDate(nextDate.getDate() + 1);
             }
             currentDate = nextDate;

            // Logic to add task
            if (dateStr < today) continue; // Don't backfill past

            if (dateStr === today) {
                // If today matches the new schedule...
                const hasToday = updatedKeptTasks.some(t => t.habitId === updatedHabit.id && t.date === today);
                if (!hasToday) {
                    newTasks.push(createHabitTask(updatedHabit, dateStr));
                }
            } 
            else {
                // Future tasks
                newTasks.push(createHabitTask(updatedHabit, dateStr));
            }
        }

        return [...updatedKeptTasks, ...newTasks];
    });
  };

  const deleteHabit = (habitId: string) => {
    setHabits(prev => prev.filter(h => h.id !== habitId));
    
    const today = getToday();
    setTasks(prev => prev.filter(t => {
        if (t.isHabit && t.habitId === habitId && t.date >= today) {
            return false;
        }
        return true;
    }));
  };

  const renderView = () => {
    switch (currentView) {
      case 'planner': 
        return <Planner tasks={tasks} setTasks={updateTasks} onAddTask={addTask} />;
      case 'plan': 
        return <Plan 
          habits={habits} tasks={tasks} 
          onAddHabit={addHabit} onEditHabit={editHabit} onDeleteHabit={deleteHabit}
          transactions={transactions} setTransactions={setTransactions}
          financeGoals={financeGoals} setFinanceGoals={setFinanceGoals}
          foodLogs={foodLogs} onUpdateFoodLog={handleUpdateFoodLog}
          nutritionGoals={nutritionGoals} setNutritionGoals={setNutritionGoals}
        />;
      case 'reflect': 
        return <Journal tasks={tasks} journalEntries={journalEntries} onUpdateEntry={handleUpdateJournal} />;
      case 'dashboard': 
        return <Dashboard 
          tasks={tasks} 
          habits={habits} 
          journalEntries={journalEntries}
          transactions={transactions}
          financeGoals={financeGoals}
          foodLogs={foodLogs}
          nutritionGoals={nutritionGoals}
        />;
      default: 
        return <Planner tasks={tasks} setTasks={updateTasks} onAddTask={addTask} />;
    }
  };

  // Desktop Sidebar Item
  const NavItem = ({ view, icon: Icon, label }: { view: View; icon: React.ElementType; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
        currentView === view 
          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
          : 'text-gray-500 hover:bg-indigo-50 hover:text-indigo-600'
      }`}
    >
      <Icon size={20} className={currentView === view ? 'text-white' : 'text-gray-400 group-hover:text-indigo-600'} />
      <span className={`font-medium text-sm ${currentView === view ? 'text-white' : 'text-gray-600 group-hover:text-indigo-600'}`}>{label}</span>
    </button>
  );

  // Mobile Bottom Nav Item
  const MobileNavItem = ({ view, icon: Icon, label }: { view: View; icon: React.ElementType; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all duration-200 w-full ${
        currentView === view 
          ? 'text-indigo-600' 
          : 'text-gray-400 hover:text-gray-600'
      }`}
    >
      <div className={`p-1.5 rounded-full mb-0.5 ${currentView === view ? 'bg-indigo-50' : ''}`}>
        <Icon size={22} strokeWidth={currentView === view ? 2.5 : 2} />
      </div>
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-white">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-gray-100 flex-col bg-white h-full shrink-0">
        <div className="p-8">
           <div className="flex items-center gap-2 mb-2">
             <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
               <span className="text-white font-bold text-xl">Z</span>
             </div>
             <span className="text-xl font-bold text-gray-900 tracking-tight">Zenith</span>
           </div>
           <p className="text-xs text-gray-500 pl-10">Elevate your daily life</p>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <NavItem view="planner" icon={Calendar} label="Daily Planner" />
          <NavItem view="plan" icon={MapIcon} label="Plan" />
          <NavItem view="reflect" icon={BookOpen} label="Reflect" />
          <NavItem view="dashboard" icon={LayoutDashboard} label="Dashboard" />
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold">
              <User size={18} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">User Profile</p>
              <p className="text-xs text-gray-500">Pro Plan</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <main className="flex-1 overflow-hidden relative">
          {renderView()}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden flex justify-around items-center bg-white/90 backdrop-blur-lg border-t border-gray-100 pb-safe pt-1 px-2 shadow-lg z-50">
          <MobileNavItem view="planner" icon={Calendar} label="Planner" />
          <MobileNavItem view="plan" icon={Target} label="Plan" />
          <MobileNavItem view="reflect" icon={BookOpen} label="Reflect" />
          <MobileNavItem view="dashboard" icon={LayoutDashboard} label="Dashboard" />
        </nav>
      </div>
    </div>
  );
}

export default App;