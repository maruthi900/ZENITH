import React, { useMemo, useState } from 'react';
import { 
    Activity, TrendingUp, CheckCircle, Brain, 
    Moon, Zap, DollarSign, Utensils, Award, Flame,
    ArrowUpRight, Calendar, Clock, BarChart3, PieChart,
    Wallet, TrendingDown, Sun, Battery, Filter, AlertCircle,
    Target, Smile
} from 'lucide-react';
import { Task, Habit, JournalEntry, DailyFoodLog, NutritionGoals, Transaction, FinancialGoals } from '../types';

interface DashboardProps {
    tasks: Task[];
    habits: Habit[];
    journalEntries: Record<string, JournalEntry>;
    transactions: Transaction[];
    financeGoals: FinancialGoals;
    foodLogs: Record<string, DailyFoodLog>;
    nutritionGoals: NutritionGoals;
}

type TimeRange = 'week' | 'month' | 'quarter' | 'year';

// --- UTILITIES ---

const parseLocalDate = (dateStr: string) => {
    if (!dateStr) return new Date();
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
};

const getDateRange = (range: TimeRange) => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    
    switch (range) {
        case 'week': start.setDate(end.getDate() - 6); break; 
        case 'month': start.setDate(end.getDate() - 29); break;
        case 'quarter': start.setDate(end.getDate() - 89); break;
        case 'year': start.setDate(end.getDate() - 364); break;
    }
    return { start, end };
};

const getBuckets = (range: TimeRange) => {
    const buckets: { label: string, start: Date, end: Date }[] = [];
    const { start } = getDateRange(range);
    
    let count = 0;
    let step = 1; 
    
    if (range === 'week') { count = 7; step = 1; }
    else if (range === 'month') { count = 6; step = 5; } 
    else if (range === 'quarter') { count = 12; step = 7; } 
    else if (range === 'year') { count = 12; step = 30; } 

    for (let i = 0; i < count; i++) {
        const bucketStart = new Date(start);
        bucketStart.setDate(start.getDate() + (i * step));
        bucketStart.setHours(0, 0, 0, 0);

        const bucketEnd = new Date(bucketStart);
        bucketEnd.setDate(bucketStart.getDate() + step - 1);
        bucketEnd.setHours(23, 59, 59, 999);
        
        let label = '';
        if (range === 'week') label = bucketStart.toLocaleDateString('en-US', { weekday: 'narrow' });
        else if (range === 'year') label = bucketStart.toLocaleDateString('en-US', { month: 'short' });
        else if (range === 'month') label = `${bucketStart.getDate()}/${bucketStart.getMonth()+1}`;
        else label = bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        buckets.push({ label, start: bucketStart, end: bucketEnd });
    }
    return buckets;
};

// --- SVG CHART COMPONENTS ---

const LineChart = ({ data, color, refLine }: { data: {label: string, value: number, value2?: number}[], color: string, refLine?: number }) => {
    if (data.length === 0) return null;
    const maxVal = Math.max(...data.map(d => Math.max(d.value, d.value2 || 0)), refLine || 0) || 10;
    const height = 150;
    const width = 100; // percent
    const points = data.map((d, i) => `${(i / (data.length - 1)) * 100},${100 - (d.value / maxVal) * 100}`).join(' ');
    const points2 = data.some(d => d.value2 !== undefined) 
        ? data.map((d, i) => `${(i / (data.length - 1)) * 100},${100 - ((d.value2 || 0) / maxVal) * 100}`).join(' ')
        : null;

    return (
        <div className="h-full w-full flex flex-col justify-end">
             <div className="flex-1 relative w-full overflow-visible">
                <svg viewBox={`0 0 100 100`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
                    {/* Grid lines */}
                    <line x1="0" y1="0" x2="100" y2="0" stroke="#f3f4f6" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
                    <line x1="0" y1="50" x2="100" y2="50" stroke="#f3f4f6" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
                    
                    {/* Reference Line */}
                    {refLine && (
                         <line x1="0" y1={100 - (refLine/maxVal)*100} x2="100" y2={100 - (refLine/maxVal)*100} stroke="#9ca3af" strokeWidth="1" strokeDasharray="2,2" vectorEffect="non-scaling-stroke" />
                    )}

                    {/* Secondary Line (e.g. Mood) */}
                    {points2 && (
                        <polyline points={points2} fill="none" stroke="#f59e0b" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                    )}

                    {/* Main Line */}
                    <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                    
                    {/* Dots */}
                    {data.map((d, i) => (
                        <g key={i}>
                            <circle cx={(i / (data.length - 1)) * 100} cy={100 - (d.value / maxVal) * 100} r="3" fill="white" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                             {d.value2 !== undefined && (
                                <circle cx={(i / (data.length - 1)) * 100} cy={100 - (d.value2 / maxVal) * 100} r="2" fill="white" stroke="#f59e0b" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                             )}
                        </g>
                    ))}
                </svg>
             </div>
             <div className="flex justify-between mt-2 px-1">
                 {data.map((d, i) => (
                     <span key={i} className="text-[9px] text-gray-400">{d.label}</span>
                 ))}
             </div>
        </div>
    );
};

const BarChart = ({ data, color, type = 'single', refLine }: { data: {label: string, value: number, value2?: number}[], color: string, type?: 'single'|'grouped'|'stacked', refLine?: number }) => {
    if (data.length === 0) return null;
    const maxVal = Math.max(...data.map(d => type === 'stacked' ? d.value + (d.value2 || 0) : Math.max(d.value, d.value2 || 0)), refLine || 0) || 10;
    
    return (
        <div className="h-full w-full flex flex-col justify-end">
            <div className="flex-1 relative w-full flex items-end justify-between gap-1">
                 {refLine && (
                    <div className="absolute w-full border-t border-dashed border-gray-400 z-0 pointer-events-none" style={{ bottom: `${(refLine/maxVal)*100}%` }}></div>
                 )}
                 {data.map((d, i) => (
                     <div key={i} className="flex-1 h-full flex items-end justify-center group relative">
                         {/* Tooltip */}
                         <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 text-white text-[10px] px-2 py-1 rounded pointer-events-none whitespace-nowrap z-20">
                             {d.label}: {Math.round(d.value)} {d.value2 ? `/ ${Math.round(d.value2)}` : ''}
                         </div>

                         {type === 'single' && (
                             <div className={`w-full max-w-[20px] rounded-t-sm transition-all duration-500 ${color}`} style={{ height: `${(d.value / maxVal) * 100}%` }}></div>
                         )}
                         {type === 'grouped' && (
                             <div className="flex gap-0.5 h-full items-end w-full justify-center">
                                 <div className={`w-full max-w-[12px] rounded-t-sm bg-green-400`} style={{ height: `${(d.value / maxVal) * 100}%` }}></div>
                                 <div className={`w-full max-w-[12px] rounded-t-sm bg-red-400`} style={{ height: `${((d.value2 || 0) / maxVal) * 100}%` }}></div>
                             </div>
                         )}
                          {type === 'stacked' && (
                             <div className={`w-full max-w-[24px] rounded-t-sm bg-gray-100 relative overflow-hidden`} style={{ height: `${((d.value + (d.value2 || 0)) / maxVal) * 100}%` }}>
                                  <div className={`absolute bottom-0 w-full bg-indigo-500 transition-all duration-500`} style={{ height: `${(d.value / (d.value + (d.value2 || 0))) * 100}%` }}></div>
                             </div>
                         )}
                     </div>
                 ))}
            </div>
            <div className="flex justify-between mt-2 px-1">
                 {data.map((d, i) => (
                     <span key={i} className="text-[9px] text-gray-400 truncate max-w-[30px] text-center">{d.label}</span>
                 ))}
             </div>
        </div>
    )
}

// --- SUB-COMPONENTS ---

const KpiCard = ({ icon: Icon, color, label, value, subValue, trend }: any) => (
    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-2 rounded-xl ${color.bg} ${color.text}`}>
                <Icon size={20} />
            </div>
            {trend !== undefined && (
                <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {trend >= 0 ? <ArrowUpRight size={12}/> : <TrendingDown size={12}/>}
                    {Math.abs(trend)}%
                </div>
            )}
        </div>
        <div>
            <h3 className="text-2xl font-light text-gray-800 tracking-tight">{value}</h3>
            <div className="flex justify-between items-end mt-1">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
                {subValue && <p className="text-xs text-gray-500 font-medium">{subValue}</p>}
            </div>
        </div>
    </div>
);

const ChartContainer = ({ title, children, subtitle, legend }: any) => (
    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col h-full overflow-hidden min-h-[300px]">
        <div className="mb-6 flex justify-between items-start">
            <div>
                <h3 className="text-sm font-bold text-gray-700">{title}</h3>
                {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
            </div>
            {legend && <div className="flex gap-3">{legend}</div>}
        </div>
        <div className="flex-1 w-full relative">
            {children}
        </div>
    </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ 
    tasks, habits, journalEntries, 
    transactions, financeGoals,
    foodLogs, nutritionGoals
}) => {
    const [timeRange, setTimeRange] = useState<TimeRange>('week');

    // --- DATA PROCESSING ---

    const filteredData = useMemo(() => {
        const { start, end } = getDateRange(timeRange);
        
        const inRange = (dStr: string) => {
            const d = parseLocalDate(dStr);
            return d >= start && d <= end;
        };

        const rangeTasks = tasks.filter(t => inRange(t.date));
        const rangeHabits = rangeTasks.filter(t => t.isHabit);
        const rangeTx = transactions.filter(t => inRange(t.date));
        const rangeEntries = (Object.values(journalEntries) as JournalEntry[]).filter(j => inRange(j.date));
        
        // Map food logs to array for easier processing
        const rangeFood = Object.keys(foodLogs)
            .filter(d => inRange(d))
            .map(d => ({ date: d, ...foodLogs[d] }));

        return { rangeTasks, rangeHabits, rangeTx, rangeEntries, rangeFood, start, end };
    }, [timeRange, tasks, transactions, journalEntries, foodLogs]);

    const metrics = useMemo(() => {
        const { rangeTasks, rangeHabits, rangeTx, rangeEntries } = filteredData;

        // 1. Productivity
        const totalTasks = rangeTasks.length;
        const completedTasks = rangeTasks.filter(t => t.completed).length;
        const efficiency = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
        
        // 2. Habits
        const totalHabitInstances = rangeHabits.length;
        const completedHabitInstances = rangeHabits.filter(t => t.completed).length;
        const habitConsistency = totalHabitInstances ? Math.round((completedHabitInstances / totalHabitInstances) * 100) : 0;

        // 3. Mood & Energy
        const avgMood = rangeEntries.length ? Math.round(rangeEntries.reduce((acc, c) => acc + (c.overallRating || 0), 0) / rangeEntries.length * 10) / 10 : 0;
        const avgEnergy = rangeEntries.length ? Math.round(rangeEntries.reduce((acc, c) => 
            acc + (c.entries.reduce((sum, e) => sum + (e.energy === 'High' ? 3 : e.energy === 'Medium' ? 2 : 1), 0) / (c.entries.length || 1)), 0
        ) / rangeEntries.length * 10) / 10 : 0;

        // 4. Finance
        const income = rangeTx.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
        const expenses = rangeTx.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
        const savings = income - expenses;

        return { efficiency, habitConsistency, avgMood, avgEnergy, income, expenses, savings };
    }, [filteredData]);

    const chartData = useMemo(() => {
        const buckets = getBuckets(timeRange);
        
        const data = buckets.map(b => {
            const bStart = b.start.getTime();
            const bEnd = b.end.getTime();
            const inBucket = (dateStr: string) => {
                 const d = parseLocalDate(dateStr).getTime();
                 return d >= bStart && d <= bEnd;
            };

            // Tasks & Habits
            const bTasks = tasks.filter(t => inBucket(t.date));
            const bHabits = bTasks.filter(t => t.isHabit);
            const taskRate = bTasks.length ? (bTasks.filter(t => t.completed).length / bTasks.length) * 100 : 0;
            const habitRate = bHabits.length ? (bHabits.filter(t => t.completed).length / bHabits.length) * 100 : 0;

            // Mood
            const bEntries = (Object.values(journalEntries) as JournalEntry[]).filter(j => inBucket(j.date));
            const moodScore = bEntries.length ? bEntries.reduce((acc, e) => acc + (e.overallRating || 0), 0) / bEntries.length : undefined;

            // Finance
            const bTx = transactions.filter(t => inBucket(t.date));
            const inc = bTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
            const exp = bTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

            // Food
            const bFood = Object.keys(foodLogs).filter(d => inBucket(d)).map(d => foodLogs[d]);
            const calories = bFood.reduce((sum, day) => {
                const dayCals = ['breakfast', 'lunch', 'dinner', 'snacks'].reduce((s: number, m: any) => 
                    s + (day[m as keyof DailyFoodLog] as any[]).reduce((ms: number, i: any) => ms + (i.calories * i.quantity), 0)
                , 0);
                return sum + dayCals;
            }, 0) / (bFood.length || 1); // Average for bucket

            return { 
                label: b.label, 
                taskRate, 
                habitRate, 
                moodScore: moodScore ? moodScore * 10 : undefined, // Scale mood to 0-100 for overlay
                income: inc,
                expense: exp,
                calories
            };
        });
        return data;
    }, [timeRange, tasks, journalEntries, transactions, foodLogs]);

    const skippedStats = useMemo(() => {
        const reasons: Record<string, number> = {};
        Object.values(journalEntries).forEach((j: JournalEntry) => {
            j.skippedTasks?.forEach(s => {
                reasons[s.category] = (reasons[s.category] || 0) + 1;
            });
        });
        return Object.entries(reasons).sort((a,b) => b[1] - a[1]);
    }, [journalEntries]);

    // --- RENDER ---

    return (
        <div className="flex flex-col h-full bg-gray-50/50 overflow-hidden">
            {/* Header */}
            <div className="bg-white border-b border-gray-100 p-6 sticky top-0 z-10 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h1 className="text-2xl font-light text-gray-800">Analytics</h1>
                    <p className="text-sm text-gray-500 font-light">Deep dive into your performance.</p>
                </div>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                    {(['week', 'month', 'quarter', 'year'] as TimeRange[]).map(r => (
                        <button
                            key={r}
                            onClick={() => setTimeRange(r)}
                            className={`px-4 py-1.5 text-xs font-medium rounded-lg capitalize transition-all ${timeRange === r ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 pb-24">
                <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
                    
                    {/* KPI Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <KpiCard icon={CheckCircle} color={{bg: 'bg-indigo-50', text: 'text-indigo-600'}} label="Habit Consistency" value={`${metrics.habitConsistency}%`} trend={2} />
                        <KpiCard icon={TrendingUp} color={{bg: 'bg-green-50', text: 'text-green-600'}} label="Productivity" value={`${metrics.efficiency}%`} trend={-1} />
                        <KpiCard icon={Smile} color={{bg: 'bg-amber-50', text: 'text-amber-600'}} label="Avg Mood" value={`${metrics.avgMood}/10`} />
                        <KpiCard icon={Wallet} color={{bg: 'bg-blue-50', text: 'text-blue-600'}} label="Net Savings" value={`${financeGoals.currency}${metrics.savings.toLocaleString()}`} />
                    </div>

                    {/* ROW 1: Habits vs Mood & Finance */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <ChartContainer 
                            title="Habits & Mood Correlation" 
                            subtitle="Does consistency impact your happiness?"
                            legend={
                                <>
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500"><span className="w-2 h-2 rounded-full bg-indigo-500"></span>Consistency</div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500"><span className="w-2 h-2 rounded-full bg-amber-400"></span>Mood</div>
                                </>
                            }
                        >
                            <LineChart 
                                data={chartData.map(d => ({ label: d.label, value: d.habitRate, value2: d.moodScore }))} 
                                color="#6366f1" 
                            />
                        </ChartContainer>

                        <ChartContainer 
                            title="Financial Flow" 
                            subtitle="Income vs Expenses over time"
                            legend={
                                <>
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500"><span className="w-2 h-2 rounded-full bg-green-400"></span>In</div>
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500"><span className="w-2 h-2 rounded-full bg-red-400"></span>Out</div>
                                </>
                            }
                        >
                            <BarChart 
                                data={chartData.map(d => ({ label: d.label, value: d.income, value2: d.expense }))} 
                                color="bg-gray-200" 
                                type="grouped"
                            />
                        </ChartContainer>
                    </div>

                    {/* ROW 2: Food Analysis & Peak Hours */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                         <div className="lg:col-span-2">
                             <ChartContainer 
                                title="Calorie Tracking Analysis" 
                                subtitle={`Target: ${nutritionGoals.calories} kcal`}
                             >
                                 <div className="h-full w-full flex flex-col justify-end">
                                     {/* Custom Bar Chart for Food with coloring logic */}
                                     <div className="flex-1 relative w-full flex items-end justify-between gap-2">
                                         {/* Target Line */}
                                         <div className="absolute w-full border-t border-dashed border-gray-400 z-0" style={{ bottom: `50%` }}></div>
                                         <div className="absolute right-0 bottom-[52%] text-[9px] bg-gray-100 px-1 rounded text-gray-500">Target</div>
                                         
                                         {chartData.map((d, i) => {
                                             const pct = Math.min(100, (d.calories / (nutritionGoals.calories * 1.5)) * 100); // Scale relative to 1.5x target
                                             const isOver = d.calories > nutritionGoals.calories;
                                             return (
                                                 <div key={i} className="flex-1 h-full flex items-end justify-center group relative">
                                                     <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 bg-gray-800 text-white text-[10px] px-2 py-1 rounded">{Math.round(d.calories)} kcal</div>
                                                     <div 
                                                        className={`w-full max-w-[30px] rounded-t-sm transition-all duration-500 ${isOver ? 'bg-red-400' : 'bg-green-400'}`} 
                                                        style={{ height: `${(d.calories / (nutritionGoals.calories * 1.5)) * 100}%` }}
                                                     ></div>
                                                 </div>
                                             )
                                         })}
                                     </div>
                                     <div className="flex justify-between mt-2 px-1">
                                         {chartData.map((d, i) => <span key={i} className="text-[9px] text-gray-400">{d.label}</span>)}
                                     </div>
                                 </div>
                             </ChartContainer>
                         </div>
                         
                         <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col">
                             <h3 className="text-sm font-bold text-gray-700 mb-4">Skipped Tasks Breakdown</h3>
                             {skippedStats.length > 0 ? (
                                 <div className="flex-1 overflow-y-auto space-y-3">
                                     {skippedStats.map(([reason, count]) => (
                                         <div key={reason} className="flex items-center justify-between">
                                             <div className="flex items-center gap-2">
                                                 <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                                 <span className="text-xs text-gray-600 capitalize">{reason}</span>
                                             </div>
                                             <span className="text-xs font-bold text-gray-800">{count}</span>
                                         </div>
                                     ))}
                                 </div>
                             ) : (
                                 <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-400 text-xs">
                                     <CheckCircle size={32} className="mb-2 text-green-200"/>
                                     <p>No skipped tasks logged.</p>
                                 </div>
                             )}
                         </div>
                    </div>

                </div>
            </div>
        </div>
    );
};