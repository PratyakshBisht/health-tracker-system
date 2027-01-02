import { createChatCompletion, MeshClientError } from '../lib/meshClient';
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
 * Generates deterministic summary feedback when the Mesh API key is unset or unavailable.
 */
export function buildFallbackFeedback(summary: HealthMetricSummary): string {
  const sleepNote =
    summary.averageSleepHours >= 7
      ? `Sleep averaged ${summary.averageSleepHours} hrs/night, which meets a solid baseline.`
      : `Sleep averaged ${summary.averageSleepHours} hrs/night; aim for 7+ hours where possible.`;

  const workoutNote =
    summary.totalWorkoutMinutes >= 150
      ? `Completed ${summary.totalWorkoutMinutes} workout minutes (${summary.totalCaloriesBurned} kcal burned).`
      : `Logged ${summary.totalWorkoutMinutes} workout minutes; building toward 150 weekly minutes is a strong target.`;

  return [
    workoutNote,
    sleepNote,
    `Logged ${summary.totalCaloriesConsumed} kcal consumed and ${summary.totalHydrationMl} ml hydration.`,
  ].join(' ');
}

/**
 * Sends a validated weekly health log to the Mesh API and returns concise feedback.
 * Falls back to a deterministic summary when MESH_API_KEY is missing or the request fails.
 */
export async function generateWeeklyInsight(
  log: WeeklyHealthLog,
  options: MeshCompletionOptions = {}
): Promise<WeeklyInsightResult> {
  const summary = summarizeWeeklyMetrics(log);
  const messages = buildWeeklyInsightMessages(log, summary);

  try {
    const response = await createChatCompletion(messages, options);
    const feedback = response.choices[0]?.message?.content?.trim();

    if (!feedback) {
      return {
        summary,
        feedback: buildFallbackFeedback(summary),
        source: 'fallback',
        warning: 'Mesh API returned an empty completion; using local summary fallback.',
      };
    }

    return {
      summary,
      feedback,
      source: 'mesh',
    };
  } catch (error: unknown) {
    if (error instanceof MeshClientError && error.code === 'INVALID_INPUT') {
      throw error;
    }

    const warning =
      error instanceof Error
        ? error.message
        : 'Mesh API request failed; using local summary fallback.';

    return {
      summary,
      feedback: buildFallbackFeedback(summary),
      source: 'fallback',
      warning,
    };
  }
}
