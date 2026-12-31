export type ISODateString = string;

export type WorkoutIntensity = 'low' | 'medium' | 'high';

export type SleepQuality = 'poor' | 'fair' | 'good' | 'excellent';

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface WorkoutEntry {
  id?: string;
  type: string;
  durationMinutes: number;
  intensity: WorkoutIntensity;
  caloriesBurned?: number;
  notes?: string;
  startedAt: ISODateString;
}

export interface SleepEntry {
  id?: string;
  hours: number;
  quality: SleepQuality;
  notes?: string;
  recordedAt: ISODateString;
}

export interface CalorieEntry {
  id?: string;
  mealName: string;
  category?: MealCategory;
  calories: number;
  proteinGrams?: number;
  carbsGrams?: number;
  fatGrams?: number;
  notes?: string;
  recordedAt: ISODateString;
}

export interface HydrationEntry {
  id?: string;
  amountMl: number;
  notes?: string;
  recordedAt: ISODateString;
}

export interface DailyHealthMetrics {
  date: ISODateString;
  workouts: WorkoutEntry[];
  sleep?: SleepEntry;
  calories: CalorieEntry[];
  hydration: HydrationEntry[];
}

export interface WeeklyHealthLog {
  userId?: string;
  weekStart: ISODateString;
  weekEnd: ISODateString;
  workouts: WorkoutEntry[];
  sleep: SleepEntry[];
  calories: CalorieEntry[];
  hydration: HydrationEntry[];
}

export interface HealthMetricSummary {
  totalWorkoutMinutes: number;
  totalCaloriesConsumed: number;
  totalCaloriesBurned: number;
  averageSleepHours: number;
  totalHydrationMl: number;
}
