import { useTuningContext, DEFAULT_TUNING, type TuningValues } from '@/app/state/TuningContext'

export function useTuning(): TuningValues {
  return useTuningContext()?.values ?? DEFAULT_TUNING
}
