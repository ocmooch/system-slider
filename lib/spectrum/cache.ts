import { generateSpectrum } from './generate'
import type { SpectrumResponse } from './types'

// Cache key: concept.trim().toLowerCase() when no framing;
// concept:framing when framing is present and non-empty.
// Absent and empty-string framing produce the same normalized form.
export function normalizeKey(concept: string, framing?: string): string {
  const c = concept.trim().toLowerCase()
  const f = framing ? framing.trim().toLowerCase() : ''
  return f ? `${c}:${f}` : c
}

// Entry point for all callers. Normalizes inputs before calling generateSpectrum
// so case/whitespace variants share the same unstable_cache entry.
// framing is coerced to '' (not undefined) for consistent argument serialization.
export async function getCachedSpectrum(
  concept: string,
  framing?: string,
): Promise<SpectrumResponse> {
  const normalizedConcept = concept.trim().toLowerCase()
  const normalizedFraming = framing ? framing.trim().toLowerCase() : ''
  return generateSpectrum(normalizedConcept, normalizedFraming)
}
