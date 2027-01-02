import { HealthMetricSummary, WeeklyHealthLog } from '../types/health';
import { validateWeeklyHealthLog } from '../utils/validateHealth';

export interface WeeklyInsightResult {
  summary: HealthMetricSummary;
  feedback: string;
  source: 'mesh' | 'fallback';
  warning?: string;
}

/**
 * Validates a weekly health log and computes aggregate metric totals.
 */
export function summarizeWeeklyMetrics(log: WeeklyHealthLog): HealthMetricSummary {
  const report = validateWeeklyHealthLog(log);
  if (!report.valid) {
    throw new Error(`Invalid weekly health log: ${report.errors.join('; ')}`);
  }

  const totalWorkoutMinutes = log.workouts.reduce(
    (total, entry) => total + entry.durationMinutes,
    0
  );
  const totalCaloriesConsumed = log.calories.reduce((total, entry) => total + entry.calories, 0);
  const totalCaloriesBurned = log.workouts.reduce(
    (total, entry) => total + (entry.caloriesBurned ?? 0),
    0
  );
  const totalSleepHours = log.sleep.reduce((total, entry) => total + entry.hours, 0);
  const averageSleepHours =
    log.sleep.length > 0 ? Number((totalSleepHours / log.sleep.length).toFixed(2)) : 0;
  const totalHydrationMl = log.hydration.reduce((total, entry) => total + entry.amountMl, 0);

  return {
    totalWorkoutMinutes,
    totalCaloriesConsumed,
    totalCaloriesBurned,
    averageSleepHours,
    totalHydrationMl,
  };
}
