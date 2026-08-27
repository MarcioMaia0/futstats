import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import {
  Text,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';

type BreakpointKey = 'base' | 'sm' | 'md' | 'lg' | 'xl';
type ResponsiveValue<T> = Partial<Record<BreakpointKey, T>>;
type GridConfig = ResponsiveValue<number>;
type GridSpanConfig = ResponsiveValue<number> | number;

type AppViewProps = ViewProps & {
  breakpointSource?: 'container' | 'viewport';
  children?: ReactNode;
  containerWidth?: number;
  gap?: number;
  grid?: GridConfig;
  span?: GridSpanConfig;
};

type AppTextProps = TextProps & {
  children?: ReactNode;
  responsiveClassName?: ResponsiveValue<string>;
  responsiveStyle?: ResponsiveValue<TextStyle>;
};

type GridContextValue = {
  breakpointWidth: number;
  columns: number;
  gap: number;
  width: number;
};

const BREAKPOINTS: Array<{ key: Exclude<BreakpointKey, 'base'>; minWidth: number }> = [
  { key: 'sm', minWidth: 520 },
  { key: 'md', minWidth: 768 },
  { key: 'lg', minWidth: 1024 },
  { key: 'xl', minWidth: 1200 },
];

const GridContext = createContext<GridContextValue | null>(null);

export function AppView({
  breakpointSource = 'viewport',
  children,
  containerWidth,
  gap = 0,
  grid,
  onLayout,
  span,
  style,
  ...props
}: AppViewProps) {
  const { width: viewportWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const parentGrid = useContext(GridContext);
  const resolvedGridWidth = containerWidth ?? measuredWidth;
  const breakpointWidth = breakpointSource === 'container' && resolvedGridWidth ? resolvedGridWidth : viewportWidth;
  const resolvedColumns = grid ? normalizePositiveInteger(resolveResponsiveValue(grid, breakpointWidth) ?? 1, 1) : 1;

  const gridContext = useMemo<GridContextValue | null>(() => {
    if (!grid) {
      return null;
    }

    return {
      breakpointWidth,
      columns: resolvedColumns,
      gap,
      width: resolvedGridWidth,
    };
  }, [breakpointWidth, gap, grid, resolvedColumns, resolvedGridWidth]);

  const gridStyle = grid
    ? ({
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap,
      } satisfies ViewStyle)
    : null;
  const spanStyle = parentGrid ? buildSpanStyle(span ?? 1, parentGrid, viewportWidth) : null;

  const content = gridContext ? <GridContext.Provider value={gridContext}>{children}</GridContext.Provider> : children;

  return (
    <View
      onLayout={(event) => {
        if (grid && !containerWidth) {
          setMeasuredWidth(event.nativeEvent.layout.width);
        }

        onLayout?.(event);
      }}
      style={[gridStyle, spanStyle, style]}
      {...props}
    >
      {content}
    </View>
  );
}

export function AppText({
  children,
  className,
  responsiveClassName,
  responsiveStyle,
  style,
  ...props
}: AppTextProps & { className?: string }) {
  const { width } = useWindowDimensions();
  const resolvedClassName = responsiveClassName ? resolveResponsiveValue(responsiveClassName, width) : null;
  const resolvedStyle = responsiveStyle ? resolveResponsiveValue(responsiveStyle, width) : null;

  return (
    <Text className={[className, resolvedClassName].filter(Boolean).join(' ')} style={[resolvedStyle, style]} {...props}>
      {children}
    </Text>
  );
}

function buildSpanStyle(span: GridSpanConfig, grid: GridContextValue, viewportWidth: number): ViewStyle {
  if (!grid.width) {
    return { width: '100%' };
  }

  const resolvedSpan = typeof span === 'number' ? span : resolveResponsiveValue(span, grid.breakpointWidth || viewportWidth) ?? 1;
  const normalizedSpan = Math.min(normalizePositiveInteger(resolvedSpan, 1), grid.columns);
  const totalGap = grid.gap * (grid.columns - 1);
  const columnWidth = (grid.width - totalGap) / grid.columns;
  const itemWidth = columnWidth * normalizedSpan + grid.gap * (normalizedSpan - 1);

  return { width: itemWidth };
}

function resolveResponsiveValue<T>(value: ResponsiveValue<T>, width: number): T | undefined {
  let resolved = value.base;

  for (const breakpoint of BREAKPOINTS) {
    if (width >= breakpoint.minWidth && value[breakpoint.key] !== undefined) {
      resolved = value[breakpoint.key];
    }
  }

  return resolved;
}

function normalizePositiveInteger(value: number, fallback: number) {
  if (!Number.isFinite(value) || value < 1) {
    return fallback;
  }

  return Math.floor(value);
}
