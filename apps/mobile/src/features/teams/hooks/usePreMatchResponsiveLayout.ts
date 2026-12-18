import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import {
  resolveResponsiveCourtEnvironment,
  resolveResponsiveCourtSize,
  resolveResponsiveCourtTokenSizing,
  type ResponsiveCourtDeviceClass,
  type ResponsiveCourtScreenOrientation,
} from '../../../components/court/useResponsiveCourtLayout';
import type { CourtOrientation } from '../../../components/court/courtPerspective';

export type PreMatchDeviceClass = ResponsiveCourtDeviceClass;
export type PreMatchLayoutMode = 'phonePortrait' | 'phoneLandscape' | 'tablet';
export type PreMatchOrientation = ResponsiveCourtScreenOrientation;
export type PreMatchCourtOrientation = CourtOrientation;

type PreMatchResponsiveSizing = {
  benchCardGap: number;
  benchCardHeight: number;
  benchCardWidth: number;
  benchContainerHeight: number;
  benchPaddingHorizontal: number;
  bottomActionHeight: number;
  courtBadgeFontSize?: number;
  courtBadgeSize: number;
  courtTokenSize: number;
  courtVerticalPadding: number;
  shellMaxWidth: number;
  sidePanelWidth: number;
};

export type PreMatchResponsiveLayout = {
  court: {
    availableHeight: number;
    availableWidth: number;
    height: number;
    orientation: PreMatchCourtOrientation;
    width: number;
  };
  deviceClass: PreMatchDeviceClass;
  height: number;
  isLandscape: boolean;
  isPhone: boolean;
  isTabletLike: boolean;
  layoutMode: PreMatchLayoutMode;
  orientation: PreMatchOrientation;
  shouldUsePageScroll: boolean;
  sizing: PreMatchResponsiveSizing;
  width: number;
};

type UsePreMatchResponsiveLayoutOptions = {
  courtOrientationOverride?: PreMatchCourtOrientation | null;
};

const COURT_LAYOUT_SAFETY_GAP = 24;

const PHONE_PORTRAIT_SIZING: PreMatchResponsiveSizing = {
  benchCardGap: 12,
  benchCardHeight: 176,
  benchCardWidth: 119,
  benchContainerHeight: 200,
  benchPaddingHorizontal: 16,
  bottomActionHeight: 90,
  courtBadgeSize: 18,
  courtTokenSize: 54,
  courtVerticalPadding: 24,
  shellMaxWidth: 430,
  sidePanelWidth: 0,
};

const PHONE_LANDSCAPE_SIZING: PreMatchResponsiveSizing = {
  benchCardGap: 7,
  benchCardHeight: 112,
  benchCardWidth: 76,
  benchContainerHeight: 120,
  benchPaddingHorizontal: 8,
  bottomActionHeight: 0,
  courtBadgeSize: 15,
  courtTokenSize: 42,
  courtVerticalPadding: 0,
  shellMaxWidth: 960,
  sidePanelWidth: 320,
};

const TABLET_PORTRAIT_SIZING: PreMatchResponsiveSizing = {
  benchCardGap: 10,
  benchCardHeight: 138,
  benchCardWidth: 94,
  benchContainerHeight: 146,
  benchPaddingHorizontal: 18,
  bottomActionHeight: 70,
  courtBadgeSize: 17,
  courtTokenSize: 48,
  courtVerticalPadding: 24,
  shellMaxWidth: 760,
  sidePanelWidth: 0,
};

const TABLET_LANDSCAPE_SIZING: PreMatchResponsiveSizing = {
  ...TABLET_PORTRAIT_SIZING,
  benchCardHeight: 96,
  benchCardWidth: 65,
  benchContainerHeight: 104,
  bottomActionHeight: 54,
  courtTokenSize: 42,
  shellMaxWidth: 820,
};

const TABLET_LANDSCAPE_BENCH_CARD_SIZE: Record<
  PreMatchCourtOrientation,
  Pick<PreMatchResponsiveSizing, 'benchCardHeight' | 'benchCardWidth' | 'benchContainerHeight'>
> = {
  horizontal: {
    benchCardHeight: 120,
    benchCardWidth: 82,
    benchContainerHeight: 128,
  },
  vertical: {
    benchCardHeight: 120,
    benchCardWidth: 82,
    benchContainerHeight: 128,
  },
};

export function usePreMatchResponsiveLayout(options: UsePreMatchResponsiveLayoutOptions = {}): PreMatchResponsiveLayout {
  const { height, width } = useWindowDimensions();

  return useMemo(
    () => resolvePreMatchResponsiveLayout(width, height, options),
    [height, options.courtOrientationOverride, width],
  );
}

export function resolvePreMatchResponsiveLayout(
  width: number,
  height: number,
  options: UsePreMatchResponsiveLayoutOptions = {},
): PreMatchResponsiveLayout {
  const environment = resolveResponsiveCourtEnvironment(width, height);
  const { deviceClass, isLandscape, isTabletLike, orientation } = environment;
  const layoutMode: PreMatchLayoutMode = isTabletLike ? 'tablet' : isLandscape ? 'phoneLandscape' : 'phonePortrait';
  const defaultCourtOrientation: PreMatchCourtOrientation = layoutMode === 'phonePortrait' ? 'vertical' : 'horizontal';
  const courtOrientation = layoutMode === 'tablet' && options.courtOrientationOverride ? options.courtOrientationOverride : defaultCourtOrientation;
  const courtTokenSizing = resolveResponsiveCourtTokenSizing({
    courtOrientation,
    deviceClass,
    orientation,
  });
  const baseSizing = resolveSizing(layoutMode, isLandscape);
  const sizing = {
    ...baseSizing,
    ...resolveCourtAwareSizing({
      courtOrientation,
      isLandscape,
      layoutMode,
    }),
    ...courtTokenSizing,
  };
  const court = resolveCourtSizing({
    height,
    isLandscape,
    layoutMode,
    orientation: courtOrientation,
    sizing,
    width,
  });

  return {
    court,
    deviceClass,
    height,
    isLandscape,
    isPhone: environment.isPhone,
    isTabletLike,
    layoutMode,
    orientation,
    shouldUsePageScroll: false,
    sizing,
    width,
  };
}

function resolveSizing(layoutMode: PreMatchLayoutMode, isLandscape: boolean): PreMatchResponsiveSizing {
  if (layoutMode === 'tablet') {
    return isLandscape ? TABLET_LANDSCAPE_SIZING : TABLET_PORTRAIT_SIZING;
  }

  if (layoutMode === 'phoneLandscape') {
    return PHONE_LANDSCAPE_SIZING;
  }

  return PHONE_PORTRAIT_SIZING;
}

function resolveCourtAwareSizing({
  courtOrientation,
  isLandscape,
  layoutMode,
}: {
  courtOrientation: PreMatchCourtOrientation;
  isLandscape: boolean;
  layoutMode: PreMatchLayoutMode;
}): Partial<PreMatchResponsiveSizing> {
  if (layoutMode === 'tablet' && isLandscape) {
    return TABLET_LANDSCAPE_BENCH_CARD_SIZE[courtOrientation];
  }

  return {};
}

function resolveCourtSizing({
  height,
  isLandscape,
  layoutMode,
  orientation,
  sizing,
  width,
}: {
  height: number;
  isLandscape: boolean;
  layoutMode: PreMatchLayoutMode;
  orientation: PreMatchCourtOrientation;
  sizing: PreMatchResponsiveSizing;
  width: number;
}) {
  const fixedVerticalHeight = resolveFixedVerticalHeight(layoutMode, sizing);
  const availableHeight = Math.max(160, height - fixedVerticalHeight - sizing.courtVerticalPadding - COURT_LAYOUT_SAFETY_GAP);
  const availableWidth = Math.max(220, resolveAvailableCourtWidth(width, layoutMode, isLandscape, sizing));
  const courtSize = resolveResponsiveCourtSize({
    availableHeight,
    availableWidth,
    orientation,
  });

  return courtSize;
}

function resolveFixedVerticalHeight(layoutMode: PreMatchLayoutMode, sizing: PreMatchResponsiveSizing) {
  if (layoutMode === 'phoneLandscape') {
    return sizing.benchContainerHeight;
  }

  if (layoutMode === 'tablet') {
    return 54 + 8 + 80 + 30 + 30 + sizing.benchContainerHeight + sizing.bottomActionHeight;
  }

  return 54 + 60 + 30 + 30 + sizing.benchContainerHeight + sizing.bottomActionHeight;
}

function resolveAvailableCourtWidth(
  width: number,
  layoutMode: PreMatchLayoutMode,
  isLandscape: boolean,
  sizing: PreMatchResponsiveSizing,
) {
  if (layoutMode === 'phoneLandscape') {
    return width - sizing.sidePanelWidth - 8;
  }

  if (layoutMode === 'tablet') {
    return width - (isLandscape ? 16 : 32);
  }

  return Math.min(width - 32, sizing.shellMaxWidth - 32);
}
