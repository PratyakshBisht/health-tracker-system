import {
  CalorieEntry,
  HydrationEntry,
  SleepEntry,
  WeeklyHealthLog,
  WorkoutEntry,
} from '../types/health';

export interface NumericRangeOptions {
  field: string;
  min?: number;
  max?: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface HealthValidationReport {
  valid: boolean;
  errors: string[];
}

export const HEALTH_RANGES = {
  calories: { min: 0 },
  sleepHours: { min: 0, max: 24 },
  workoutDurationMinutes: { min: 0 },
  hydrationMl: { min: 0 },
} as const;

/**
 * Validates that a numeric value is finite and within the configured [min, max] bounds.
 */
export function validateNumericRange(
  value: number,
  options: NumericRangeOptions
): ValidationResult {
  const { field, min, max } = options;

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { valid: false, error: `${field} must be a finite number.` };
  }

  if (min !== undefined && value < min) {
    return { valid: false, error: `${field} must be at least ${min}.` };
  }

  if (max !== undefined && value > max) {
    return { valid: false, error: `${field} must be at most ${max}.` };
  }

  return { valid: true };
}

export function validateCalories(calories: number, field = 'calories'): ValidationResult {
  return validateNumericRange(calories, { field, ...HEALTH_RANGES.calories });
}

export function validateSleepHours(hours: number, field = 'hours'): ValidationResult {
  return validateNumericRange(hours, { field, ...HEALTH_RANGES.sleepHours });
}

export function validateWorkoutDuration(
  durationMinutes: number,
  field = 'durationMinutes'
): ValidationResult {
  return validateNumericRange(durationMinutes, {
    field,
    ...HEALTH_RANGES.workoutDurationMinutes,
  });
}

export function validateHydrationAmount(amountMl: number, field = 'amountMl'): ValidationResult {
  return validateNumericRange(amountMl, { field, ...HEALTH_RANGES.hydrationMl });
}

function toReport(results: ValidationResult[]): HealthValidationReport {
  const errors = results
    .filter((result): result is { valid: false; error: string } => !result.valid && !!result.error)
    .map((result) => result.error);

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateWorkoutEntry(entry: WorkoutEntry): HealthValidationReport {
  const checks: ValidationResult[] = [validateWorkoutDuration(entry.durationMinutes)];

  if (entry.caloriesBurned !== undefined) {
    checks.push(validateCalories(entry.caloriesBurned, 'caloriesBurned'));
  }

  return toReport(checks);
}

export function validateSleepEntry(entry: SleepEntry): HealthValidationReport {
  return toReport([validateSleepHours(entry.hours)]);
}

export function validateCalorieEntry(entry: CalorieEntry): HealthValidationReport {
  const checks: ValidationResult[] = [validateCalories(entry.calories)];

  const optionalMacros: Array<[string, number | undefined]> = [
    ['proteinGrams', entry.proteinGrams],
    ['carbsGrams', entry.carbsGrams],
    ['fatGrams', entry.fatGrams],
  ];

  for (const [field, value] of optionalMacros) {
    if (value !== undefined) {
      checks.push(validateNumericRange(value, { field, min: 0 }));
    }
  }

  return toReport(checks);
}

export function validateHydrationEntry(entry: HydrationEntry): HealthValidationReport {
  return toReport([validateHydrationAmount(entry.amountMl)]);
}

export function validateWeeklyHealthLog(log: WeeklyHealthLog): HealthValidationReport {
  const errors: string[] = [];

  const collect = <T>(
    items: T[],
    prefix: string,
    validator: (item: T) => HealthValidationReport
  ): void => {
    items.forEach((item, index) => {
      const report = validator(item);
      for (const error of report.errors) {
        errors.push(`${prefix}[${index}].${error}`);
      }
    });
  };

  collect(log.workouts, 'workouts', validateWorkoutEntry);
  collect(log.sleep, 'sleep', validateSleepEntry);
  collect(log.calories, 'calories', validateCalorieEntry);
  collect(log.hydration, 'hydration', validateHydrationEntry);

  return {
    valid: errors.length === 0,
    errors,
  };
}
