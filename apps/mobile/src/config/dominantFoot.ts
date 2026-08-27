import type { OptionSelectItem } from '../components/inputs/OptionSelectField';

export type PlayerDominantFoot = 'RIGHT' | 'LEFT' | 'BOTH';
export type DatabaseDominantFoot = 'RIGHT' | 'LEFT' | 'AMBIDEXTROUS';

export const DOMINANT_FOOT_OPTIONS: Array<OptionSelectItem<PlayerDominantFoot>> = [
  { label: 'Destro', shortLabel: 'Destro', value: 'RIGHT' },
  { label: 'Canhoto', shortLabel: 'Canhoto', value: 'LEFT' },
  { label: 'Ambidestro', shortLabel: 'Amb.', value: 'BOTH' },
];

export function mapDatabaseDominantFoot(value: DatabaseDominantFoot | null | undefined): PlayerDominantFoot | null {
  if (value === 'AMBIDEXTROUS') {
    return 'BOTH';
  }

  return value ?? null;
}

