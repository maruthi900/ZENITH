import React, { useState, useMemo } from 'react';
import { 
    Flame, Plus, CheckCircle2, Target, Utensils, DollarSign, 
    Book, Music, Briefcase, Smile, Coffee, Dumbbell, X, PlusCircle, Trash2, 
    BarChart2, Zap, Pencil, Settings, PieChart, TrendingUp, TrendingDown,
    CreditCard, Wallet, ShoppingBag, Home, Car, HeartPulse
} from 'lucide-react';
import { Habit, SubTask, Task, FoodItem, DailyFoodLog, NutritionGoals, Transaction, FinancialGoals } from '../types';

interface PlanProps {
    habits: Habit[];
    tasks: Task[];
    onAddHabit: (habit: Habit) => void;
    onEditHabit: (habit: Habit) => void;
    onDeleteHabit: (id: string) => void;

    // Finance Props
    transactions: Transaction[];
    setTransactions: (t: Transaction[]) => void;
    financeGoals: FinancialGoals;
    setFinanceGoals: (g: FinancialGoals) => void;

    // Nutrition Props (Updated to Record)
    foodLogs: Record<string, DailyFoodLog>;
    onUpdateFoodLog: (date: string, log: DailyFoodLog) => void;
    nutritionGoals: NutritionGoals;
    setNutritionGoals: (g: NutritionGoals) => void;
}

const categories = ["Health", "Creative", "Reading", "Mindfulness", "Work", "Social"];
const icons: Record<string, React.ElementType> = {
    dumbbell: Dumbbell,
    book: Book,
    music: Music,
    briefcase: Briefcase,
    smile: Smile,
    coffee: Coffee,
    flame: Flame
};

// Financial Categories
const expenseCategories = [
    { name: 'Housing', icon: Home, color: 'text-blue-500', bg: 'bg-blue-50' },
    { name: 'Food & Dining', icon: Utensils, color: 'text-orange-500', bg: 'bg-orange-50' },
    { name: 'Transportation', icon: Car, color: 'text-indigo-500', bg: 'bg-indigo-50' },
    { name: 'Shopping', icon: ShoppingBag, color: 'text-pink-500', bg: 'bg-pink-50' },
    { name: 'Health', icon: HeartPulse, color: 'text-red-500', bg: 'bg-red-50' },
    { name: 'Entertainment', icon: Music, color: 'text-purple-500', bg: 'bg-purple-50' },
    { name: 'Utilities', icon: Zap, color: 'text-yellow-500', bg: 'bg-yellow-50' },
    { name: 'Misc', icon: DollarSign, color: 'text-gray-500', bg: 'bg-gray-50' },
];

// Moved outside component to avoid re-creation
const IconComponent = ({ iconKey, size = 20, className = "" }: { iconKey: string, size?: number, className?: string }) => {
    const Icon = icons[iconKey] || Flame;
    return <Icon size={size} className={className} />;
};

// Helper for local date string YYYY-MM-DD
const getToday = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const Plan: React.FC<PlanProps> = ({ 
    habits, tasks, onAddHabit, onEditHabit, onDeleteHabit,
    transactions, setTransactions, financeGoals, setFinanceGoals,
    foodLogs, onUpdateFoodLog, nutritionGoals, setNutritionGoals
}) => {
    const [activeTab, setActiveTab] = useState<'habits' | 'food' | 'finance'>('habits');
    
    // --- HABIT STATE ---
    const [showHabitForm, setShowHabitForm] = useState(false);
    const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editHabitId, setEditHabitId] = useState<string | null>(null);

    // Habit Form State
    const [hName, setHName] = useState('');
    const [hCategory, setHCategory] = useState(categories[0]);
    const [hIcon, setHIcon] = useState('dumbbell');
    const [hFreq, setHFreq] = useState('Daily');
    const [hDuration, setHDuration] = useState('30m');
    const [hTimeSlot, setHTimeSlot] = useState('08:00');
    const [hStartDate, setHStartDate] = useState(getToday());
    const [hEndDate, setHEndDate] = useState(getToday());
    const [tempSubTasks, setTempSubTasks] = useState<SubTask[]>([]);
    const [newSubTaskTitle, setNewSubTaskTitle] = useState('');

    // --- FOOD STATE ---
    const [showFoodForm, setShowFoodForm] = useState(false);
    const [showGoalForm, setShowGoalForm] = useState(false);
    const [currentMealType, setCurrentMealType] = useState<keyof Omit<DailyFoodLog, 'date'> | null>(null);
    const currentFoodDate = getToday(); // Plan operates on Today's food log
    
    const foodLog = useMemo(() => {
        return foodLogs[currentFoodDate] || {
            date: currentFoodDate,
            breakfast: [],
            lunch: [],
            dinner: [],
            snacks: []
        };
    }, [foodLogs, currentFoodDate]);

    // Food Form State
    const [foodName, setFoodName] = useState('');
    const [foodCals, setFoodCals] = useState('');
    const [foodProtein, setFoodProtein] = useState('');
    const [foodCarbs, setFoodCarbs] = useState('');
    const [foodFats, setFoodFats] = useState('');
    const [foodQty, setFoodQty] = useState('1');
    const [foodUnit, setFoodUnit] = useState('serving');

    // --- FINANCE STATE ---
    const [showFinanceForm, setShowFinanceForm] = useState(false);
    const [showBudgetForm, setShowBudgetForm] = useState(false);

    // Finance Form State
    const [txType, setTxType] = useState<'income' | 'expense'>('expense');
    const [txAmount, setTxAmount] = useState('');
    const [txCategory, setTxCategory] = useState(expenseCategories[0].name);
    const [txDesc, setTxDesc] = useState('');
    const [txDate, setTxDate] = useState(getToday());

    // --- ANALYTICS CALCULATIONS (HABITS) ---
    const analytics = useMemo(() => {
        const habitTasks = tasks.filter(t => t.isHabit);
        const completedHabits = habitTasks.filter(t => t.completed);
        
        // 1. Completion Rate
        const completionRate = habitTasks.length > 0 
            ? Math.round((completedHabits.length / habitTasks.length) * 100) 
            : 0;

        // 2. Streaks
        let streak = 0;
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const hasDoneHabit = tasks.some(t => t.isHabit && t.completed && t.date === dateStr);
            if (hasDoneHabit) streak++;
            else if (i > 0) break; 
        }

        // 3. Time of Day Analysis
        const timeOfDay = { morning: 0, afternoon: 0, evening: 0 };
        completedHabits.forEach(t => {
            const h = parseInt(t.startTime.split(':')[0]);
            if (h < 12) timeOfDay.morning++;
            else if (h < 17) timeOfDay.afternoon++;
            else timeOfDay.evening++;
        });
        const maxTimeCount = Math.max(timeOfDay.morning, timeOfDay.afternoon, timeOfDay.evening, 1);

        // 4. Category Breakdown
        const catCounts: Record<string, number> = {};
        completedHabits.forEach(t => {
            const parent = habits.find(h => h.name === t.title);
            if (parent) {
                catCounts[parent.category] = (catCounts[parent.category] || 0) + 1;
            }
        });
        const sortedCats = Object.entries(catCounts).sort((a,b) => b[1] - a[1]);

        return { completionRate, streak, timeOfDay, maxTimeCount, sortedCats };
    }, [tasks, habits]);

    // --- CALCULATIONS (FOOD) ---
    const nutritionTotals = useMemo(() => {
        const totals = { calories: 0, protein: 0, carbs: 0, fats: 0 };
        const meals: (keyof Omit<DailyFoodLog, 'date'>)[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
        
        meals.forEach(meal => {
            foodLog[meal].forEach(item => {
                totals.calories += item.calories * item.quantity;
                totals.protein += item.protein * item.quantity;
                totals.carbs += item.carbs * item.quantity;
                totals.fats += item.fats * item.quantity;
            });
        });

        return totals;
    }, [foodLog]);

    // --- CALCULATIONS (FINANCE) ---
    const financeStats = useMemo(() => {
        const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const balance = totalIncome - totalExpense;
        const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
        
        // Spending by category
        const expensesByCategory: Record<string, number> = {};
        transactions.filter(t => t.type === 'expense').forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
        
        // Sort categories by spend amount
        const sortedCategories = Object.entries(expensesByCategory)
            .sort(([, a], [, b]) => b - a)
            .map(([cat, amount]) => ({
                name: cat,
                amount,
                percent: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
                meta: expenseCategories.find(c => c.name === cat) || { icon: DollarSign, color: 'text-gray-500', bg: 'bg-gray-50' }
            }));

        // Weekly Activity (Last 7 days)
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const today = new Date();
        const weeklyData = [];
        
        for(let i=6; i>=0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const dayName = days[d.getDay()];
            
            const daysExpenses = transactions
                .filter(t => t.type === 'expense' && t.date === dateStr)
                .reduce((sum, t) => sum + t.amount, 0);
                
            weeklyData.push({ day: dayName, amount: daysExpenses, date: dateStr });
        }
        
        const maxDailySpend = Math.max(...weeklyData.map(d => d.amount), 1); // Avoid div by zero

        return { totalIncome, totalExpense, balance, savingsRate, sortedCategories, weeklyData, maxDailySpend };
    }, [transactions]);

    // --- DETAILED HABIT STATS ---
    const getDetailedStats = (habit: Habit) => {
        const relevantTasks = tasks.filter(t => t.title === habit.name && t.isHabit && t.completed);
        const subTaskCounts: Record<string, number> = {};
        habit.subTasks.forEach(st => subTaskCounts[st.title] = 0);
        
        relevantTasks.forEach(t => {
            if (t.subTasks) {
                t.subTasks.forEach(st => {
                    if (st.completed) {
                        subTaskCounts[st.title] = (subTaskCounts[st.title] || 0) + 1;
                    }
                });
            }
        });

        const maxCount = Math.max(...Object.values(subTaskCounts), 1);
        return { totalCompleted: relevantTasks.length, subTaskCounts, maxCount };
    };

    // --- HANDLERS (HABITS) ---
    const openCreateForm = () => {
        setIsEditing(false);
        setEditHabitId(null);
        resetHabitForm();
        setShowHabitForm(true);
    };

    const openEditForm = (habit: Habit, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        
        setIsEditing(true);
        setEditHabitId(habit.id);
        setHName(habit.name);
        setHCategory(habit.category);
        setHIcon(habit.icon);
        setHFreq(habit.frequency);
        setHDuration(habit.duration);
        setHTimeSlot(habit.timeSlot);
        setHStartDate(habit.startDate);
        setHEndDate(habit.endDate);
        setTempSubTasks([...habit.subTasks]);
        setShowHabitForm(true);
    };

    const handleDelete = (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (window.confirm("Are you sure? This will also remove future scheduled tasks for this habit.")) {
            onDeleteHabit(id);
        }
    };

    const addSubTask = () => {
        if (!newSubTaskTitle.trim()) return;
        setTempSubTasks([...tempSubTasks, { id: Date.now().toString(), title: newSubTaskTitle, completed: false }]);
        setNewSubTaskTitle('');
    };

    const removeSubTask = (id: string) => {
        setTempSubTasks(tempSubTasks.filter(st => st.id !== id));
    };

    const handleHabitSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const habitData: Habit = {
            id: isEditing && editHabitId ? editHabitId : Date.now().toString(),
            name: hName,
            category: hCategory,
            icon: hIcon,
            frequency: hFreq,
            duration: hDuration,
            timeSlot: hTimeSlot,
            startDate: hStartDate,
            endDate: hEndDate,
            streak: 0, 
            subTasks: tempSubTasks
        };
        if (isEditing) onEditHabit(habitData); else onAddHabit(habitData);
        setShowHabitForm(false);
        resetHabitForm();
    };

    const resetHabitForm = () => {
        setHName('');
        setHCategory(categories[0]);
        setHIcon('dumbbell');
        setHFreq('Daily');
        setHDuration('30m');
        setHTimeSlot('08:00');
        setTempSubTasks([]);
        setHStartDate(getToday());
        setHEndDate(getToday());
        setNewSubTaskTitle('');
    };

    // --- HANDLERS (FOOD) ---
    const openAddFood = (meal: keyof Omit<DailyFoodLog, 'date'>) => {
        setCurrentMealType(meal);
        setFoodName('');
        setFoodCals('');
        setFoodProtein('');
        setFoodCarbs('');
        setFoodFats('');
        setFoodQty('1');
        setFoodUnit('serving');
        setShowFoodForm(true);
    };

    const handleAddFood = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentMealType) return;

        const newItem: FoodItem = {
            id: Date.now().toString(),
            name: foodName,
            calories: parseFloat(foodCals) || 0,
            protein: parseFloat(foodProtein) || 0,
            carbs: parseFloat(foodCarbs) || 0,
            fats: parseFloat(foodFats) || 0,
            quantity: parseFloat(foodQty) || 1,
            unit: foodUnit
        };

        const updatedLog = {
            ...foodLog,
            [currentMealType]: [...foodLog[currentMealType], newItem]
        };
        onUpdateFoodLog(currentFoodDate, updatedLog);
        setShowFoodForm(false);
    };

    const removeFoodItem = (meal: keyof Omit<DailyFoodLog, 'date'>, id: string) => {
        const updatedLog = {
            ...foodLog,
            [meal]: foodLog[meal].filter(item => item.id !== id)
        };
        onUpdateFoodLog(currentFoodDate, updatedLog);
    };

    const handleGoalUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        setShowGoalForm(false);
    };

    // --- HANDLERS (FINANCE) ---
    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        const newTx: Transaction = {
            id: Date.now().toString(),
            type: txType,
            amount: parseFloat(txAmount),
            category: txType === 'income' ? 'Salary' : txCategory, // Default for income, user input for expense
            description: txDesc,
            date: txDate
        };
        setTransactions([newTx, ...transactions]);
        setShowFinanceForm(false);
        // Reset
        setTxAmount('');
        setTxDesc('');
        setTxCategory(expenseCategories[0].name);
    };

    const deleteTransaction = (id: string) => {
        setTransactions(transactions.filter(t => t.id !== id));
    };

    const handleBudgetUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        setShowBudgetForm(false);
    };

    const MacroBar = ({ label, current, target, color }: { label: string, current: number, target: number, color: string }) => {
        const percentage = Math.min(100, (current / target) * 100);
        const isOver = current > target;
        
        return (
            <div className="w-full">
                <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-gray-600">{label}</span>
                    <span className="text-gray-500">
                        <span className={`font-semibold ${isOver ? 'text-red-500' : 'text-gray-800'}`}>{Math.round(current)}</span> 
                        <span className="text-gray-300"> / </span> 
                        {target}g
                    </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                        className={`h-full rounded-full transition-all duration-700 ${isOver ? 'bg-red-400' : color}`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full overflow-hidden bg-gray-50/30">
            {/* Header with Tabs */}
            <div className="bg-white/80 backdrop-blur-sm border-b border-gray-50 p-6 pb-0 sticky top-0 z-10">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-light text-gray-800">Plan</h1>
                        <p className="text-sm text-gray-500 font-light">Structure your life, one habit at a time.</p>
                    </div>
                </div>
                
                <div className="flex gap-6 overflow-x-auto no-scrollbar">
                    <button 
                        onClick={() => setActiveTab('habits')}
                        className={`pb-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${activeTab === 'habits' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Habit Tracker
                    </button>
                    <button 
                        onClick={() => setActiveTab('food')}
                        className={`pb-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${activeTab === 'food' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Food Logging
                    </button>
                    <button 
                        onClick={() => setActiveTab('finance')}
                        className={`pb-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${activeTab === 'finance' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Financial Tracker
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6 relative">
                
                {/* --- HABITS TAB --- */}
                {activeTab === 'habits' && (
                    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
                        
                        {/* ANALYTICS DASHBOARD */}
                        {habits.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Metric Cards */}
                                <div className="space-y-4">
                                    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                                        <div className="w-12 h-12 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center">
                                            <Flame size={24} />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 uppercase font-semibold">Current Streak</p>
                                            <p className="text-2xl font-light text-gray-800">{analytics.streak} <span className="text-sm text-gray-500">days</span></p>
                                        </div>
                                    </div>
                                    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                                        <div className="w-12 h-12 bg-green-50 text-green-500 rounded-full flex items-center justify-center">
                                            <Target size={24} />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 uppercase font-semibold">Completion Rate</p>
                                            <p className="text-2xl font-light text-gray-800">{analytics.completionRate}%</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Time of Day Graph */}
                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
                                    <h3 className="text-xs text-gray-500 uppercase font-semibold mb-4">Consistency by Time</h3>
                                    <div className="space-y-3">
                                        {[
                                            { label: 'Morning', val: analytics.timeOfDay.morning, color: 'bg-indigo-400' },
                                            { label: 'Afternoon', val: analytics.timeOfDay.afternoon, color: 'bg-amber-400' },
                                            { label: 'Evening', val: analytics.timeOfDay.evening, color: 'bg-purple-400' }
                                        ].map((item) => (
                                            <div key={item.label} className="flex items-center gap-3">
                                                <span className="text-xs text-gray-500 w-16">{item.label}</span>
                                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full ${item.color} rounded-full transition-all duration-500`}
                                                        style={{ width: `${(item.val / analytics.maxTimeCount) * 100}%` }}
                                                    />
                                                </div>
                                                <span className="text-xs font-medium text-gray-600">{item.val}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Category Breakdown */}
                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
                                    <h3 className="text-xs text-gray-500 uppercase font-semibold mb-4">Top Categories</h3>
                                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                                        {analytics.sortedCats.length > 0 ? (
                                            analytics.sortedCats.map(([cat, count]) => (
                                                <div key={cat} className="flex justify-between items-center p-2 hover:bg-gray-50 rounded-lg transition-colors">
                                                    <span className="text-sm text-gray-600">{cat}</span>
                                                    <span className="text-xs font-semibold bg-indigo-50 text-indigo-600 px-2 py-1 rounded-full">{count} done</span>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-xs text-gray-400 italic mt-4">Start completing habits to see stats.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* HABIT LIST HEADER */}
                        <div className="flex justify-between items-end border-b border-gray-200 pb-2">
                            <h2 className="text-lg font-light text-gray-800">Your Routines</h2>
                            <button 
                                onClick={openCreateForm}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg shadow-lg shadow-gray-200 hover:bg-gray-800 transition-all text-sm font-medium"
                            >
                                <Plus size={16} /> <span className="hidden md:inline">New Habit</span><span className="md:hidden">Add</span>
                            </button>
                        </div>

                        {/* HABIT CARDS */}
                        {habits.length === 0 ? (
                            <div className="text-center py-10 bg-white rounded-3xl border border-gray-100 shadow-sm">
                                <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Target className="text-indigo-400" size={32} />
                                </div>
                                <h3 className="text-lg font-medium text-gray-800">No Habits Yet</h3>
                                <p className="text-gray-500 text-sm mt-1 mb-6">Start building your routine today.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {habits.map(habit => (
                                    <div key={habit.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden flex flex-col justify-between h-full">
                                        {/* Edit/Delete Actions */}
                                        <div className="absolute top-4 right-4 z-30 flex gap-2">
                                            <button 
                                                type="button"
                                                onClick={(e) => openEditForm(habit, e)}
                                                className="p-2 bg-white text-gray-500 hover:text-indigo-600 rounded-lg shadow-sm border border-gray-100 hover:border-indigo-100 transition-colors"
                                                title="Edit Habit"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={(e) => handleDelete(habit.id, e)}
                                                className="p-2 bg-white text-gray-500 hover:text-red-600 rounded-lg shadow-sm border border-gray-100 hover:border-red-100 transition-colors"
                                                title="Delete Habit"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>

                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity z-0">
                                            <IconComponent iconKey={habit.icon} size={100} />
                                        </div>
                                        
                                        <div className="relative z-10">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                                                    <IconComponent iconKey={habit.icon} size={24} />
                                                </div>
                                                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">{habit.category}</span>
                                            </div>
                                            
                                            <h3 className="text-lg font-semibold text-gray-700 mb-1">{habit.name}</h3>
                                            <p className="text-xs text-gray-500 mb-4">{habit.frequency} • {habit.duration}</p>
                                            
                                            <div className="space-y-2 mt-4">
                                                <div className="flex items-center text-xs text-gray-500 gap-2">
                                                    <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                                        <CheckCircle2 size={10} />
                                                    </div>
                                                    <span>{habit.startDate} - {habit.endDate}</span>
                                                </div>
                                                {habit.subTasks.length > 0 && (
                                                    <div className="text-xs text-gray-400 pl-6">
                                                        {habit.subTasks.length} subtasks defined
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="relative z-10 mt-6 pt-4 border-t border-gray-50">
                                            <button 
                                                onClick={() => setSelectedHabit(habit)}
                                                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-indigo-600 font-medium hover:bg-indigo-50 rounded-lg transition-colors"
                                            >
                                                <BarChart2 size={16} /> View Stats & History
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                
                {/* --- FOOD TAB --- */}
                {activeTab === 'food' && (
                    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
                         {/* Nutrition Dashboard */}
                        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
                             {/* ... (Content matches original) ... */}
                             <div className="absolute top-0 right-0 p-6 opacity-5">
                                <Utensils size={150} />
                            </div>
                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <h2 className="text-xl font-light text-gray-800">Daily Intake</h2>
                                        <p className="text-sm text-gray-500">Track your fuel.</p>
                                    </div>
                                    <button 
                                        onClick={() => setShowGoalForm(true)}
                                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                    >
                                        <Settings size={20} />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                                    {/* Calories Circle */}
                                    <div className="flex flex-col items-center justify-center border-r-0 lg:border-r border-gray-100 lg:pr-8 pb-6 lg:pb-0 border-b lg:border-b-0">
                                        <div className="relative w-32 h-32 flex items-center justify-center">
                                            <svg className="w-full h-full transform -rotate-90">
                                                <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
                                                <circle 
                                                    cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="transparent" 
                                                    className={`${nutritionTotals.calories > nutritionGoals.calories ? 'text-red-400' : 'text-green-500'} transition-all duration-1000`} 
                                                    strokeDasharray={351} 
                                                    strokeDashoffset={351 - (Math.min(nutritionTotals.calories, nutritionGoals.calories * 1.5) / nutritionGoals.calories) * 351} 
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                            <div className="absolute text-center">
                                                <span className="text-2xl font-bold text-gray-800 block">{Math.round(nutritionTotals.calories)}</span>
                                                <span className="text-xs text-gray-400 uppercase tracking-wide">kcal</span>
                                            </div>
                                        </div>
                                        <div className="mt-2 text-center">
                                            <p className="text-xs text-gray-500">Target: {nutritionGoals.calories}</p>
                                        </div>
                                    </div>

                                    {/* Macros Bars */}
                                    <div className="lg:col-span-3 flex flex-col justify-center gap-6 lg:pl-4">
                                        <MacroBar label="Protein" current={nutritionTotals.protein} target={nutritionGoals.protein} color="bg-blue-400" />
                                        <MacroBar label="Carbs" current={nutritionTotals.carbs} target={nutritionGoals.carbs} color="bg-amber-400" />
                                        <MacroBar label="Fats" current={nutritionTotals.fats} target={nutritionGoals.fats} color="bg-yellow-400" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Meals Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {(['breakfast', 'lunch', 'dinner', 'snacks'] as const).map((meal) => (
                                <div key={meal} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col h-full">
                                    <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-50">
                                        <h3 className="capitalize text-lg font-medium text-gray-700">{meal}</h3>
                                        <button 
                                            onClick={() => openAddFood(meal)}
                                            className="w-8 h-8 rounded-full bg-gray-50 hover:bg-indigo-50 text-gray-600 hover:text-indigo-600 flex items-center justify-center transition-colors"
                                        >
                                            <Plus size={16} />
                                        </button>
                                    </div>
                                    
                                    <div className="flex-1 space-y-3">
                                        {foodLog[meal].length === 0 ? (
                                            <div className="text-center py-6 text-gray-400 text-sm italic">
                                                No food logged yet
                                            </div>
                                        ) : (
                                            foodLog[meal].map(item => (
                                                <div key={item.id} className="flex justify-between items-center group p-2 hover:bg-gray-50 rounded-lg transition-colors">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-800">{item.name}</p>
                                                        <p className="text-xs text-gray-500">
                                                            {item.quantity} {item.unit} • <span className="text-indigo-500 font-medium">{Math.round(item.calories * item.quantity)} kcal</span>
                                                        </p>
                                                        <div className="flex gap-2 mt-0.5 text-[10px] text-gray-400">
                                                            <span>P: {Math.round(item.protein * item.quantity)}g</span>
                                                            <span>C: {Math.round(item.carbs * item.quantity)}g</span>
                                                            <span>F: {Math.round(item.fats * item.quantity)}g</span>
                                                        </div>
                                                    </div>
                                                    <button 
                                                        onClick={() => removeFoodItem(meal, item.id)}
                                                        className="text-gray-300 hover:text-red-400 md:opacity-0 md:group-hover:opacity-100 opacity-100 transition-opacity"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    {/* Meal Summary */}
                                    {foodLog[meal].length > 0 && (
                                        <div className="mt-4 pt-3 border-t border-gray-50 flex justify-end">
                                            <span className="text-xs font-bold text-gray-600">
                                                Total: {Math.round(foodLog[meal].reduce((sum, i) => sum + (i.calories * i.quantity), 0))} kcal
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                 {/* --- FINANCE TAB --- */}
                 {activeTab === 'finance' && (
                    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
                         {/* Header & Balance Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="col-span-1 md:col-span-2 bg-gradient-to-br from-indigo-900 to-indigo-700 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <Wallet size={120} />
                                </div>
                                <div className="relative z-10 flex flex-col justify-between h-full">
                                    <div>
                                        <p className="text-indigo-200 text-sm font-medium">Total Balance</p>
                                        <h2 className="text-3xl font-bold mt-1">{financeGoals.currency}{financeStats.balance.toLocaleString()}</h2>
                                    </div>
                                    <div className="mt-6 flex gap-6">
                                        <div>
                                            <div className="flex items-center gap-1 text-green-300 text-xs mb-1">
                                                <TrendingUp size={12}/> Income
                                            </div>
                                            <p className="font-semibold text-lg">{financeGoals.currency}{financeStats.totalIncome.toLocaleString()}</p>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1 text-red-300 text-xs mb-1">
                                                <TrendingDown size={12}/> Expenses
                                            </div>
                                            <p className="font-semibold text-lg">{financeGoals.currency}{financeStats.totalExpense.toLocaleString()}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-1 md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Budget Progress */}
                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="text-xs text-gray-400 uppercase font-semibold">Monthly Budget</p>
                                            <p className="text-xl font-light text-gray-800 mt-1">
                                                {financeGoals.currency}{financeStats.totalExpense.toLocaleString()} <span className="text-sm text-gray-400">/ {financeGoals.currency}{financeGoals.monthlyBudget}</span>
                                            </p>
                                        </div>
                                        <button onClick={() => setShowBudgetForm(true)} className="text-gray-400 hover:text-indigo-600">
                                            <Settings size={16} />
                                        </button>
                                    </div>
                                    <div className="mt-4">
                                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-700 ${financeStats.totalExpense > financeGoals.monthlyBudget ? 'bg-red-500' : 'bg-indigo-500'}`}
                                                style={{ width: `${Math.min(100, (financeStats.totalExpense / financeGoals.monthlyBudget) * 100)}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-right mt-1 text-gray-500">
                                            {Math.round((financeStats.totalExpense / financeGoals.monthlyBudget) * 100)}% Used
                                        </p>
                                    </div>
                                </div>

                                {/* Savings Rate */}
                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <p className="text-xs text-gray-400 uppercase font-semibold">Savings Rate</p>
                                        <p className="text-xl font-light text-gray-800 mt-1">{financeStats.savingsRate.toFixed(1)}%</p>
                                    </div>
                                    <div className="mt-4 flex items-center gap-2">
                                        <p className="text-xs text-gray-500">
                                            Goal: {financeGoals.currency}{financeGoals.savingsGoal}
                                        </p>
                                        {financeStats.balance >= financeGoals.savingsGoal && (
                                            <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] rounded-full font-medium">On Track</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                         {/* Charts Area */}
                         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Spending Trends (Bar Chart) */}
                            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-sm font-semibold text-gray-700 mb-6">Spending Trends (Last 7 Days)</h3>
                                <div className="h-48 flex items-end justify-between gap-2">
                                    {financeStats.weeklyData.map((d, i) => (
                                        <div key={i} className="flex flex-col items-center flex-1 h-full justify-end group">
                                            <div className="relative w-full flex justify-center items-end" style={{ height: '100%' }}>
                                                {/* Tooltip */}
                                                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 text-white text-[10px] px-2 py-1 rounded pointer-events-none whitespace-nowrap">
                                                    {financeGoals.currency}{d.amount}
                                                </div>
                                                <div 
                                                    style={{ height: `${(d.amount / financeStats.maxDailySpend) * 100}%` }} 
                                                    className={`w-full max-w-[30px] rounded-t-sm transition-all duration-500 ${d.date === getToday() ? 'bg-indigo-500' : 'bg-indigo-100 hover:bg-indigo-300'}`}
                                                ></div>
                                            </div>
                                            <span className="text-[10px] text-gray-400 mt-2">{d.day}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                             {/* Spending by Category */}
                             <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
                                <h3 className="text-sm font-semibold text-gray-700 mb-4">Where am I spending?</h3>
                                <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                                    {financeStats.sortedCategories.length > 0 ? (
                                        financeStats.sortedCategories.map((cat, idx) => (
                                            <div key={idx}>
                                                <div className="flex justify-between items-center text-sm mb-1">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`p-1 rounded-md ${cat.meta.bg} ${cat.meta.color}`}>
                                                            <cat.meta.icon size={12} />
                                                        </div>
                                                        <span className="text-gray-600">{cat.name}</span>
                                                    </div>
                                                    <span className="font-medium text-gray-800">{financeGoals.currency}{cat.amount}</span>
                                                </div>
                                                <div className="h-1.5 bg-gray-50 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full ${cat.meta.color.replace('text-', 'bg-')}`} 
                                                        style={{ width: `${cat.percent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-400 italic text-center mt-10">No expenses recorded yet.</p>
                                    )}
                                </div>
                            </div>
                         </div>
                         
                         {/* Recent Transactions List */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                                <h3 className="text-lg font-light text-gray-800">Recent Transactions</h3>
                                <button 
                                    onClick={() => setShowFinanceForm(true)}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg shadow-lg hover:bg-gray-800 transition-all text-sm font-medium"
                                >
                                    <Plus size={16} /> <span className="hidden md:inline">Add Transaction</span><span className="md:hidden">Add</span>
                                </button>
                            </div>
                            <div className="divide-y divide-gray-50">
                                {transactions.length === 0 ? (
                                    <div className="p-8 text-center text-gray-400 text-sm">No transactions yet. Add one to get started!</div>
                                ) : (
                                    transactions.slice(0, 10).map((tx) => {
                                        const CatIcon = expenseCategories.find(c => c.name === tx.category)?.icon || DollarSign;
                                        return (
                                            <div key={tx.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'income' ? 'bg-green-50 text-green-600' : 'bg-rose-50 text-rose-500'}`}>
                                                        {tx.type === 'income' ? <TrendingUp size={18} /> : <CatIcon size={18} />}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">{tx.description || tx.category}</p>
                                                        <p className="text-xs text-gray-500">{tx.date} • {tx.category}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <span className={`font-medium ${tx.type === 'income' ? 'text-green-600' : 'text-gray-900'}`}>
                                                        {tx.type === 'income' ? '+' : '-'}{financeGoals.currency}{tx.amount.toLocaleString()}
                                                    </span>
                                                    <button 
                                                        onClick={() => deleteTransaction(tx.id)}
                                                        className="text-gray-300 hover:text-red-500 md:opacity-0 md:group-hover:opacity-100 opacity-100 transition-opacity"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                    </div>
                 )}
            </div>

            {/* --- MODALS (Habit Form, Food Form, Goal Form, Finance Form, etc.) --- */}
            {/* Same as before but referencing handled handlers ... */}
            {/* HABIT FORM */}
            {showHabitForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl shadow-indigo-200/50 w-full max-w-2xl overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50 sticky top-0 z-10">
                            <h2 className="text-lg font-light text-gray-800">
                                {isEditing ? 'Edit Habit' : 'Create New Habit'}
                            </h2>
                            <button onClick={() => setShowHabitForm(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        {/* ... Habit Form Fields ... */}
                        <div className="p-8 overflow-y-auto">
                            <form onSubmit={handleHabitSubmit} className="space-y-6">
                                {/* ... Basic Info ... */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Habit Name</label>
                                        <input type="text" required value={hName} onChange={(e) => setHName(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 outline-none transition-colors text-gray-700 bg-white" placeholder="e.g. Gym Workout" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Category</label>
                                        <select value={hCategory} onChange={(e) => setHCategory(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 outline-none bg-white text-gray-700">
                                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Icon</label>
                                        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                            {Object.keys(icons).map(key => (
                                                <button key={key} type="button" onClick={() => setHIcon(key)} className={`p-2 rounded-lg transition-all shrink-0 ${hIcon === key ? 'bg-indigo-100 text-indigo-600 ring-2 ring-indigo-500 ring-offset-1' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}><IconComponent iconKey={key} size={18} /></button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                {/* ... Scheduling ... */}
                                <div className="border-t border-gray-100 pt-6">
                                    <h3 className="text-sm font-medium text-gray-800 mb-4">Scheduling</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Frequency</label>
                                            <select value={hFreq} onChange={(e) => setHFreq(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none bg-white text-gray-700">
                                                <option>Daily</option><option>Weekly</option><option>Monthly</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Duration</label>
                                            <input type="text" value={hDuration} onChange={(e) => setHDuration(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none text-gray-700 bg-white" placeholder="e.g. 1h 30m" />
                                        </div>
                                        <div className="sm:col-span-2 md:col-span-1">
                                            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">Time Slot</label>
                                            <input type="time" value={hTimeSlot} onChange={(e) => setHTimeSlot(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none text-gray-700 bg-white [color-scheme:light]" />
                                        </div>
                                    </div>
                                </div>
                                {/* ... Date Range ... */}
                                <div className="border-t border-gray-100 pt-6">
                                    <h3 className="text-sm font-medium text-gray-800 mb-4">Planner Integration</h3>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">From Date</label>
                                            <input type="date" value={hStartDate} onChange={(e) => setHStartDate(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none text-gray-700 bg-white [color-scheme:light]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wide">To Date</label>
                                            <input type="date" value={hEndDate} onChange={(e) => setHEndDate(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none text-gray-700 bg-white [color-scheme:light]" />
                                        </div>
                                    </div>
                                    {isEditing && <p className="text-xs text-amber-500 mt-2">Note: Editing this will update future scheduled tasks for this habit.</p>}
                                </div>
                                {/* ... Subtasks ... */}
                                <div className="border-t border-gray-100 pt-6">
                                    <h3 className="text-sm font-medium text-gray-800 mb-4">Sub-tasks / Variations</h3>
                                    <div className="flex gap-2 mb-3">
                                        <input type="text" value={newSubTaskTitle} onChange={(e) => setNewSubTaskTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubTask())} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg outline-none text-sm bg-white text-gray-900" placeholder="Add variation..." />
                                        <button type="button" onClick={addSubTask} className="bg-gray-100 hover:bg-gray-200 text-gray-600 p-2 rounded-lg transition-colors"><PlusCircle size={20} /></button>
                                    </div>
                                    <ul className="space-y-2">
                                        {tempSubTasks.map(st => (
                                            <li key={st.id} className="flex justify-between items-center bg-gray-50 px-3 py-2 rounded-lg text-sm text-gray-900">
                                                <span>{st.title}</span>
                                                <button type="button" onClick={() => removeSubTask(st.id)} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="pt-4 flex gap-4">
                                    <button type="button" onClick={() => setShowHabitForm(false)} className="flex-1 px-4 py-3 border border-gray-200 text-gray-500 rounded-xl hover:bg-gray-50 transition-colors font-medium">Cancel</button>
                                    <button type="submit" className="flex-1 px-4 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 shadow-lg shadow-gray-200 transition-all font-medium">{isEditing ? 'Update Habit' : 'Create Habit & Plan'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            
            {/* ... Other Modals ... */}
            {/* FOOD MODAL - Use new handled logic */}
            {showFoodForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-green-50/50 sticky top-0 z-10">
                            <h2 className="text-lg font-light text-gray-800 capitalize">Add to {currentMealType}</h2>
                            <button onClick={() => setShowFoodForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <form onSubmit={handleAddFood} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Food Name</label>
                                    <input type="text" required value={foodName} onChange={e => setFoodName(e.target.value)} placeholder="e.g. Grilled Chicken Breast" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-green-500" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Calories</label><input type="number" required value={foodCals} onChange={e => setFoodCals(e.target.value)} placeholder="0" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-green-500" /></div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div><label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Qty</label><input type="number" required step="0.1" value={foodQty} onChange={e => setFoodQty(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-green-500" /></div>
                                        <div><label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Unit</label><input type="text" value={foodUnit} onChange={e => setFoodUnit(e.target.value)} placeholder="serv" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-green-500" /></div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div><label className="block text-xs font-bold text-blue-500 mb-1 uppercase">Protein</label><input type="number" value={foodProtein} onChange={e => setFoodProtein(e.target.value)} placeholder="0g" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500" /></div>
                                    <div><label className="block text-xs font-bold text-amber-500 mb-1 uppercase">Carbs</label><input type="number" value={foodCarbs} onChange={e => setFoodCarbs(e.target.value)} placeholder="0g" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-amber-500" /></div>
                                    <div><label className="block text-xs font-bold text-yellow-500 mb-1 uppercase">Fats</label><input type="number" value={foodFats} onChange={e => setFoodFats(e.target.value)} placeholder="0g" className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-yellow-500" /></div>
                                </div>
                                <button type="submit" className="w-full py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium mt-4">Add Food</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            
            {/* GOALS SETTING MODAL */}
            {showGoalForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                         <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-indigo-50/50 sticky top-0 z-10">
                            <h2 className="text-lg font-light text-gray-800">Daily Nutrition Targets</h2>
                            <button onClick={() => setShowGoalForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <form onSubmit={handleGoalUpdate} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Calories Target</label>
                                    <input type="number" value={nutritionGoals.calories} onChange={e => setNutritionGoals({...nutritionGoals, calories: parseInt(e.target.value) || 0})} className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-indigo-500" />
                                </div>
                                {/* ... Macros ... */}
                                <div className="grid grid-cols-3 gap-3">
                                    <div><label className="block text-xs font-bold text-blue-500 mb-1 uppercase">Protein</label><input type="number" value={nutritionGoals.protein} onChange={e => setNutritionGoals({...nutritionGoals, protein: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500" /></div>
                                    <div><label className="block text-xs font-bold text-amber-500 mb-1 uppercase">Carbs</label><input type="number" value={nutritionGoals.carbs} onChange={e => setNutritionGoals({...nutritionGoals, carbs: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-amber-500" /></div>
                                    <div><label className="block text-xs font-bold text-yellow-500 mb-1 uppercase">Fats</label><input type="number" value={nutritionGoals.fats} onChange={e => setNutritionGoals({...nutritionGoals, fats: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-yellow-500" /></div>
                                </div>
                                <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium mt-2">Save Goals</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* FINANCE TRANSACTION MODAL */}
             {showFinanceForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gradient-to-r from-gray-50 to-white sticky top-0 z-10">
                            <h2 className="text-lg font-light text-gray-800">Add Transaction</h2>
                            <button onClick={() => setShowFinanceForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <form onSubmit={handleAddTransaction} className="p-6 space-y-5">
                                <div className="flex bg-gray-100 rounded-lg p-1">
                                    <button type="button" onClick={() => setTxType('income')} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${txType === 'income' ? 'bg-white shadow-sm text-green-600' : 'text-gray-500 hover:text-gray-700'}`}>Income</button>
                                    <button type="button" onClick={() => setTxType('expense')} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${txType === 'expense' ? 'bg-white shadow-sm text-red-500' : 'text-gray-500 hover:text-gray-700'}`}>Expense</button>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Amount</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-light">{financeGoals.currency}</span>
                                        <input type="number" required value={txAmount} onChange={e => setTxAmount(e.target.value)} className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 text-lg font-medium text-gray-900 bg-white" placeholder="0.00" />
                                    </div>
                                </div>
                                {txType === 'expense' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Category</label>
                                        <select value={txCategory} onChange={e => setTxCategory(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-900">
                                            {expenseCategories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                        </select>
                                    </div>
                                )}
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Description</label><input type="text" required value={txDesc} onChange={e => setTxDesc(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 text-gray-900 bg-white" placeholder={txType === 'income' ? "e.g. Salary, Freelance" : "e.g. Grocery, Uber"} /></div>
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Date</label><input type="date" required value={txDate} onChange={e => setTxDate(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 text-gray-600 bg-white [color-scheme:light]" /></div>
                                <button type="submit" className="w-full py-4 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium mt-2">Save Transaction</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            
            {/* FINANCE BUDGET MODAL */}
             {showBudgetForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-50 flex justify-between items-center sticky top-0 z-10">
                            <h2 className="text-lg font-light text-gray-800">Set Financial Goals</h2>
                            <button onClick={() => setShowBudgetForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <form onSubmit={handleBudgetUpdate} className="p-6 space-y-4">
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Currency</label><select value={financeGoals.currency} onChange={e => setFinanceGoals({...financeGoals, currency: e.target.value})} className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 text-center text-lg font-bold text-gray-800 bg-white"><option value="₹">INR (₹)</option><option value="$">USD ($)</option><option value="€">EUR (€)</option><option value="£">GBP (£)</option><option value="¥">JPY (¥)</option><option value="AED">AED (د.إ)</option></select></div>
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Monthly Budget</label><input type="number" required value={financeGoals.monthlyBudget} onChange={e => setFinanceGoals({...financeGoals, monthlyBudget: parseInt(e.target.value) || 0})} className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-900" /></div>
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Savings Goal</label><input type="number" required value={financeGoals.savingsGoal} onChange={e => setFinanceGoals({...financeGoals, savingsGoal: parseInt(e.target.value) || 0})} className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-900" /></div>
                                <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium mt-2">Update Goals</button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* DETAILED STATS MODAL */}
            {selectedHabit && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100 animate-slide-up flex flex-col max-h-[90vh]">
                        <div className="bg-indigo-600 p-6 text-white flex justify-between items-start sticky top-0 z-10">
                             <div>
                                <h2 className="text-2xl font-light">{selectedHabit.name} Analytics</h2>
                                <p className="text-indigo-100 text-sm mt-1">Tracking your consistency and variations</p>
                             </div>
                             <button onClick={() => setSelectedHabit(null)} className="bg-white/10 hover:bg-white/20 p-2 rounded-lg transition-colors"><X size={20} /></button>
                        </div>
                        <div className="p-8 overflow-y-auto">
                            {(() => {
                                const stats = getDetailedStats(selectedHabit);
                                return (
                                    <div className="space-y-8">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-center"><p className="text-gray-400 text-xs uppercase font-bold">Total Sessions</p><p className="text-3xl text-gray-800 font-light mt-1">{stats.totalCompleted}</p></div>
                                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-center"><p className="text-gray-400 text-xs uppercase font-bold">Target</p><p className="text-3xl text-gray-800 font-light mt-1">{selectedHabit.frequency}</p></div>
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-medium text-gray-700 mb-4 flex items-center gap-2"><Zap size={16} className="text-amber-500"/> Sub-task / Variation Breakdown</h3>
                                            {selectedHabit.subTasks.length > 0 ? (
                                                <div className="space-y-4">
                                                    {Object.entries(stats.subTaskCounts).map(([name, count]) => (
                                                        <div key={name}>
                                                            <div className="flex justify-between text-xs mb-1"><span className="font-medium text-gray-600">{name}</span><span className="text-gray-400">{count} times</span></div>
                                                            <div className="h-3 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 rounded-full transition-all duration-700" style={{ width: `${(count / stats.maxCount) * 100}%` }} /></div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (<div className="p-4 bg-gray-50 rounded-lg text-center text-sm text-gray-400">No sub-tasks defined for this habit.</div>)}
                                        </div>
                                        <div className="pt-4 border-t border-gray-100"><p className="text-xs text-gray-400 leading-relaxed text-center">Tip: Use sub-tasks to track variations like "Push Day", "Pull Day" or specific practice items like "Scales" vs "Songs".</p></div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Plan;