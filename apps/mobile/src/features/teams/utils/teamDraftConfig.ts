import type { TeamSquadAgeCategory, TeamSquadGenderCategory } from '../services/teamService';

export type TeamColorKey = 'firstColor' | 'secondColor' | 'thirdColor';

export type ModalitySquadConfig = {
  categories: Partial<Record<TeamSquadAgeCategory, TeamSquadGenderCategory[]>>;
};

export function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function uniqueValues<TValue extends string>(values: TValue[]): TValue[] {
  return Array.from(new Set(values));
}

export function buildDefaultModalitySquadConfig(): ModalitySquadConfig {
  return {
    categories: {
      ADULT: ['MALE'],
    },
  };
}
