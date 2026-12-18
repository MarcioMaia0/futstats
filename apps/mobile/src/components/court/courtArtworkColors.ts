import type { CourtArtworkColors } from './PerspectiveCourt';

export const DEFAULT_COURT_ARTWORK_COLORS: Required<CourtArtworkColors> = {
  area: '#ee1400',
  centerCircle: '#00c93a',
  line: '#d5d5d5',
  outerSurface: '#7e7e7e',
  surface: '#001e5f',
};

export function resolveCourtArtworkColors(colors?: CourtArtworkColors | null): Required<CourtArtworkColors> {
  return {
    ...DEFAULT_COURT_ARTWORK_COLORS,
    ...(colors ?? {}),
  };
}
