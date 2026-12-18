import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import type { CourtOrientation } from './courtPerspective';

export type ResponsiveCourtDeviceClass = 'phone' | 'compactTablet' | 'tablet';
export type ResponsiveCourtScreenOrientation = 'portrait' | 'landscape';

export type ResponsiveCourtTokenSizing = {
  courtBadgeFontSize?: number;
  courtBadgeSize: number;
  courtTokenSize: number;
};

export type ResponsiveCourtSize = {
  availableHeight: number;
  availableWidth: number;
  height: number;
  orientation: CourtOrientation;
  width: number;
};

export type ResponsiveCourtLayout = ResponsiveCourtTokenSizing & {
  court?: ResponsiveCourtSize;
  courtOrientation: CourtOrientation;
  deviceClass: ResponsiveCourtDeviceClass;
  height: number;
  isLandscape: boolean;
  isPhone: boolean;
  isTabletLike: boolean;
  orientation: ResponsiveCourtScreenOrientation;
  width: number;
};

type UseResponsiveCourtLayoutOptions = {
  availableHeight?: number;
  availableWidth?: number;
  courtOrientationOverride?: CourtOrientation | null;
  defaultCourtOrientation?: CourtOrientation;
  minHeight?: number;
  minWidth?: number;
};

const COURT_ASPECT_RATIO: Record<CourtOrientation, number> = {
  horizontal: 641 / 276.6,
  vertical: 376.48 / 422.1,
};

const TOKEN_SIZING: Record<
  ResponsiveCourtDeviceClass,
  Record<ResponsiveCourtScreenOrientation, Record<CourtOrientation, ResponsiveCourtTokenSizing>>
> = {
  compactTablet: {
    landscape: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 16, courtTokenSize: 46 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 16, courtTokenSize: 44 }),
    },
    portrait: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 17, courtTokenSize: 48 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 17, courtTokenSize: 48 }),
    },
  },
  phone: {
    landscape: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 20, courtTokenSize: 60 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 15, courtTokenSize: 44 }),
    },
    portrait: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 17, courtTokenSize: 48 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 18, courtTokenSize: 54 }),
    },
  },
  tablet: {
    landscape: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 20, courtTokenSize: 70 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 20, courtTokenSize: 60 }),
    },
    portrait: {
      horizontal: withCourtBadgeFontSize({ courtBadgeSize: 20, courtTokenSize: 60 }),
      vertical: withCourtBadgeFontSize({ courtBadgeSize: 20, courtTokenSize: 60 }),
    },
  },
};

function withCourtBadgeFontSize(sizing: Omit<ResponsiveCourtTokenSizing, 'courtBadgeFontSize'>): ResponsiveCourtTokenSizing {
  return {
    ...sizing,
    courtBadgeFontSize: Math.round(sizing.courtBadgeSize * 0.75),
  };
}

export function useResponsiveCourtLayout(options: UseResponsiveCourtLayoutOptions = {}): ResponsiveCourtLayout {
  const { height, width } = useWindowDimensions();

  return useMemo(() => resolveResponsiveCourtLayout(width, height, options), [height, options.courtOrientationOverride, options.defaultCourtOrientation, width]);
}

export function resolveResponsiveCourtLayout(
  width: number,
  height: number,
  options: UseResponsiveCourtLayoutOptions = {},
): ResponsiveCourtLayout {
  const environment = resolveResponsiveCourtEnvironment(width, height);
  const courtOrientation = options.courtOrientationOverride ?? options.defaultCourtOrientation ?? resolveDefaultCourtOrientation(environment.orientation);
  const tokenSizing = resolveResponsiveCourtTokenSizing({
    courtOrientation,
    deviceClass: environment.deviceClass,
    orientation: environment.orientation,
  });
  const court =
    options.availableHeight != null && options.availableWidth != null
      ? resolveResponsiveCourtSize({
          availableHeight: options.availableHeight,
          availableWidth: options.availableWidth,
          minHeight: options.minHeight,
          minWidth: options.minWidth,
          orientation: courtOrientation,
        })
      : undefined;

  return {
    ...environment,
    ...tokenSizing,
    court,
    courtOrientation,
  };
}

export function resolveResponsiveCourtSize({
  availableHeight,
  availableWidth,
  minHeight = 160,
  minWidth = 220,
  orientation,
}: {
  availableHeight: number;
  availableWidth: number;
  minHeight?: number;
  minWidth?: number;
  orientation: CourtOrientation;
}): ResponsiveCourtSize {
  const safeAvailableHeight = Math.max(minHeight, availableHeight);
  const safeAvailableWidth = Math.max(minWidth, availableWidth);
  const aspectRatio = COURT_ASPECT_RATIO[orientation];
  const heightConstrainedByWidth = safeAvailableWidth / aspectRatio;
  const resolvedHeight = Math.max(minHeight, Math.min(safeAvailableHeight, heightConstrainedByWidth));
  const resolvedWidth = Math.round(resolvedHeight * aspectRatio);

  return {
    availableHeight: Math.round(safeAvailableHeight),
    availableWidth: Math.round(safeAvailableWidth),
    height: Math.round(resolvedHeight),
    orientation,
    width: Math.min(Math.round(safeAvailableWidth), resolvedWidth),
  };
}

export function resolveResponsiveCourtEnvironment(width: number, height: number) {
  const shortestSide = Math.min(width, height);
  const longestSide = Math.max(width, height);
  const isLandscape = width > height;
  const isTabletLike = shortestSide >= 600 || (shortestSide >= 520 && longestSide >= 900);
  const deviceClass: ResponsiveCourtDeviceClass = isTabletLike ? (shortestSide >= 600 ? 'tablet' : 'compactTablet') : 'phone';
  const orientation: ResponsiveCourtScreenOrientation = isLandscape ? 'landscape' : 'portrait';

  return {
    deviceClass,
    height,
    isLandscape,
    isPhone: !isTabletLike,
    isTabletLike,
    orientation,
    width,
  };
}

export function resolveResponsiveCourtTokenSizing({
  courtOrientation,
  deviceClass,
  orientation,
}: {
  courtOrientation: CourtOrientation;
  deviceClass: ResponsiveCourtDeviceClass;
  orientation: ResponsiveCourtScreenOrientation;
}): ResponsiveCourtTokenSizing {
  return TOKEN_SIZING[deviceClass][orientation][courtOrientation];
}

function resolveDefaultCourtOrientation(orientation: ResponsiveCourtScreenOrientation): CourtOrientation {
  return orientation === 'portrait' ? 'vertical' : 'horizontal';
}
