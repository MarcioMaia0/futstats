import type { ReactNode } from 'react';
import type { ScrollViewProps } from 'react-native';
import { Tabs } from 'react-native-collapsible-tab-view';

type TeamProfileCollapsibleLayoutProps = {
  children: ReactNode;
  headerHeight: number;
  renderHeader: () => React.ReactElement | null;
  renderTabBar: () => React.ReactElement | null;
  scrollProps?: Omit<ScrollViewProps, 'onScroll'>;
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
  return (
    <Tabs.Container
      allowHeaderOverscroll={false}
      containerStyle={{ backgroundColor: 'transparent' }}
      headerHeight={headerHeight}
      minHeaderHeight={0}
      pagerProps={{ scrollEnabled: false }}
      renderHeader={renderHeader}
      renderTabBar={renderTabBar}
      revealHeaderOnScroll
      tabBarHeight={tabBarHeight}
    >
      <Tabs.Tab name="home">
        <Tabs.ScrollView {...scrollProps}>
          {children}
        </Tabs.ScrollView>
      </Tabs.Tab>
    </Tabs.Container>
  );
}
