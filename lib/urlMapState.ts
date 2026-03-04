import type { ArchitectureView, Persona } from '@/lib/mapExperience';

export interface UrlMapState {
  focus: string | null;
  persona: Persona | null;
  story: string | null;
  step: number | null;
  arch: ArchitectureView | null;
  tradeoff: number | null;
}

function parseIntSafe(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseFloatSafe(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function readUrlMapState(search: string): UrlMapState {
  const params = new URLSearchParams(search);

  return {
    focus: params.get('focus'),
    persona: (params.get('persona') as Persona | null) ?? null,
    story: params.get('story'),
    step: parseIntSafe(params.get('step')),
    arch: (params.get('arch') as ArchitectureView | null) ?? null,
    tradeoff: parseFloatSafe(params.get('tradeoff')),
  };
}

export interface UrlMapWriteInput {
  focus?: string | null;
  persona?: Persona | null;
  story?: string | null;
  step?: number | null;
  arch?: ArchitectureView | null;
  tradeoff?: number | null;
}

export function writeUrlMapState(pathname: string, currentSearch: string, state: UrlMapWriteInput): string {
  const params = new URLSearchParams(currentSearch);

  const setOrDelete = (key: string, value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === '') {
      params.delete(key);
      return;
    }
    params.set(key, String(value));
  };

  setOrDelete('focus', state.focus);
  setOrDelete('persona', state.persona);
  setOrDelete('story', state.story);
  setOrDelete('step', state.step);
  setOrDelete('arch', state.arch);
  setOrDelete('tradeoff', state.tradeoff !== null && state.tradeoff !== undefined ? Math.round(state.tradeoff) : null);

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
