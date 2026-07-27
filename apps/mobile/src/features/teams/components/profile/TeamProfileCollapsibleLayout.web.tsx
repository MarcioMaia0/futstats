import { useMemo, useRef, type ReactNode } from 'react';
import { Animated, View, type ScrollViewProps } from 'react-native';

type TeamProfileCollapsibleLayoutProps = {
  children: ReactNode;
  headerHeight: number;
  renderHeader: () => React.ReactElement | null;
  renderTabBar: () => React.ReactElement | null;
  scrollProps?: ScrollViewProps;
  tabBarHeight: number;
};

export function TeamProfileCollapsibleLayout({
  children,
  headerHeight,
  renderHeader,
  renderTabBar,
  scrollProps,
  tabBarHeight,
}: TeamProfileCollapsibleLayoutProps) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const clampedScrollY = useMemo(() => Animated.diffClamp(scrollY, 0, headerHeight), [headerHeight, scrollY]);
  const headerTranslateY = clampedScrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [0, -headerHeight],
    extrapolate: 'clamp',
  });
  const tabBarTranslateY = clampedScrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [headerHeight, 0],
    extrapolate: 'clamp',
  });
  const contentMaskTop = clampedScrollY.interpolate({
    inputRange: [0, headerHeight],
    outputRange: [headerHeight + tabBarHeight, tabBarHeight],
    extrapolate: 'clamp',
  });
  const { contentContainerStyle, onScroll, scrollEventThrottle, ...restScrollProps } = scrollProps ?? {};

  return (
    <View className="flex-1 bg-transparent">
      <Animated.View
        className="absolute inset-x-0 top-0 z-20 overflow-hidden"
        style={{ height: headerHeight, transform: [{ translateY: headerTranslateY }] }}
      >
        {renderHeader()}
      </Animated.View>
      <Animated.View
        className="absolute inset-x-0 top-0 z-30 overflow-hidden"
        style={{ minHeight: tabBarHeight, transform: [{ translateY: tabBarTranslateY }] }}
      >
        {renderTabBar()}
      </Animated.View>
      <Animated.View
        className="absolute inset-x-0 bottom-0 z-10 overflow-hidden"
        style={{ top: contentMaskTop }}
      >
        <Animated.ScrollView
          className="flex-1"
          contentContainerStyle={contentContainerStyle}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { listener: onScroll, useNativeDriver: false },
          )}
          scrollEventThrottle={scrollEventThrottle ?? 16}
          {...restScrollProps}
        >
          <Animated.View style={{ height: clampedScrollY }} />
          {children}
        </Animated.ScrollView>
      </Animated.View>
    </View>
  );
}
