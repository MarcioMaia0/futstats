import { useWindowDimensions } from 'react-native';

type DashboardShellOptions = {
  compactBreakpoint?: number;
  compactPadding?: number;
  maxWidth?: number;
  regularPadding?: number;
};

const DEFAULT_COMPACT_BREAKPOINT = 520;
const DEFAULT_COMPACT_PADDING = 14;
const DEFAULT_MAX_WIDTH = 1200;
const DEFAULT_REGULAR_PADDING = 18;

export function useDashboardShell({
  compactBreakpoint = DEFAULT_COMPACT_BREAKPOINT,
  compactPadding = DEFAULT_COMPACT_PADDING,
  maxWidth = DEFAULT_MAX_WIDTH,
  regularPadding = DEFAULT_REGULAR_PADDING,
}: DashboardShellOptions = {}) {
  const { width } = useWindowDimensions();
  const isCompact = width < compactBreakpoint;
  const pageHorizontalPadding = isCompact ? compactPadding : regularPadding;
  const availableWidth = Math.max(width - pageHorizontalPadding * 2, 0);
  const shellWidth = Math.min(availableWidth, maxWidth);

  return {
    isCompact,
    pageHorizontalPadding,
    shellWidth,
    width,
  };
}
