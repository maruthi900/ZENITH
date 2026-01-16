
export enum Priority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  duration: string; 
  startTime: string; 
  endTime: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  isHabit?: boolean;
  habitId?: string; // Link back to the parent habit
  subTasks?: SubTask[];
}

export interface Habit {
  id: string;
  name: string;
  category: string;
  icon: string; // key for icon mapping
  frequency: string;
  duration: string;
  timeSlot: string;
  startDate: string;
  endDate: string;
  subTasks: SubTask[];
  streak: number;
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number; // in grams
  carbs: number; // in grams
  fats: number; // in grams
  quantity: number;
  unit: string; // e.g., 'serving', 'g', 'cup'
}

export interface DailyFoodLog {
  date: string;
  breakfast: FoodItem[];
  lunch: FoodItem[];
  dinner: FoodItem[];
  snacks: FoodItem[];
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface FinancialGoals {
  monthlyBudget: number;
  savingsGoal: number; // Desired savings per month
  currency: string;
}

export interface SkippedTaskLog {
  taskId: string;
  taskTitle: string;
  reason: string;
  category: string; // 'Time', 'Energy', 'Focus', 'External' etc.
}

export interface JournalEntryItem {
  id: string;
  timestamp: string; // HH:MM
  title: string;
  description: string;
  mood: string; // emoji or label
  energy: 'Low' | 'Medium' | 'High';
}

export interface JournalEntry {
  date: string; // Key YYYY-MM-DD
  
  // Day Recap / Summary
  isRecapCompleted: boolean;
  daySummary?: string;
  overallRating?: number; // 1-10
  
  // Additional Metrics
  sleepQuality?: number; // 1-5
  stressLevel?: number; // 1-5
  focusLevel?: number; // 1-5

  skippedTasks?: SkippedTaskLog[];
  
  // Random Entries throughout the day
  entries: JournalEntryItem[];
}

export type View = 'planner' | 'plan' | 'reflect' | 'dashboard';