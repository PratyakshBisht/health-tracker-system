import { createChatCompletion } from '../lib/meshClient';
import { MeshCompletionOptions, MeshMessage } from '../lib/meshTypes';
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

/**
 * Formats a weekly health log and its computed summary into Mesh API chat messages.
 */
export function buildWeeklyInsightMessages(
  log: WeeklyHealthLog,
  summary: HealthMetricSummary
): MeshMessage[] {
  const userSummary = [
    `Period: ${log.weekStart} to ${log.weekEnd}`,
    `Workouts logged: ${log.workouts.length} (${summary.totalWorkoutMinutes} min total, ${summary.totalCaloriesBurned} kcal burned)`,
    `Meals logged: ${log.calories.length} (${summary.totalCaloriesConsumed} kcal consumed)`,
    `Sleep entries: ${log.sleep.length} (avg ${summary.averageSleepHours} hrs/night)`,
    `Hydration entries: ${log.hydration.length} (${summary.totalHydrationMl} ml total)`,
  ].join('\n');

  return [
    {
      role: 'system',
      content:
        'You are a concise personal health coach. Summarize weekly trends in 3 short bullet points with practical, non-medical suggestions.',
    },
    {
      role: 'user',
      content: `Review this weekly health log and provide brief actionable feedback:\n${userSummary}`,
    },
  ];
}

/**
 * Sends a validated weekly health log to the Mesh API and returns concise feedback.
 */
export async function generateWeeklyInsight(
  log: WeeklyHealthLog,
  options: MeshCompletionOptions = {}
): Promise<WeeklyInsightResult> {
  const summary = summarizeWeeklyMetrics(log);
  const messages = buildWeeklyInsightMessages(log, summary);
  const response = await createChatCompletion(messages, options);
  const feedback = response.choices[0]?.message?.content?.trim() ?? '';

  return {
    summary,
    feedback,
    source: 'mesh',
  };
}
