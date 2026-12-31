import {
  Tabs,
  TabList,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { Home, History, PieChart, Plus, Settings } from 'lucide-react-native';
import { usePathname, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BorderRadius, Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { ThemedText } from './themed-text';

type LucideIcon = typeof Home;

type TabItem = {
  name: string;
  href: Href;
  label: string;
  icon: LucideIcon;
  isAdd?: boolean;
};

const TABS: TabItem[] = [
  { name: 'home', href: '/', label: 'Home', icon: Home },
  { name: 'history', href: '/history', label: 'History', icon: History },
  { name: 'add', href: '/add', label: 'Add', icon: Plus, isAdd: true },
  { name: 'reports', href: '/reports', label: 'Reports', icon: PieChart },
  { name: 'settings', href: '/settings', label: 'Settings', icon: Settings },
];

export default function AppTabs() {
  const pathname = usePathname();

  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <BottomTabBar hidden={pathname === '/add'}>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton icon={tab.icon} label={tab.label} isAdd={tab.isAdd} />
            </TabTrigger>
          ))}
        </BottomTabBar>
      </TabList>
    </Tabs>
  );
}

type BottomTabBarProps = ComponentProps<typeof View> & { hidden?: boolean };

function BottomTabBar({ children, style, hidden, ...props }: BottomTabBarProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barWrapper,
        {
          backgroundColor: colors.surfaceContainer,
          paddingBottom: insets.bottom,
        },
        hidden && styles.hiddenBar,
      ]}
      {...props}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surfaceContainer,
            borderTopColor: colors.outline,
          },
          style,
        ]}>
        {children}
      </View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    icon: LucideIcon;
    label: string;
    isAdd?: boolean;
  };

function TabButton({
  icon: Icon,
  label,
  isAdd,
  isFocused,
  children: _children,
  style,
  ...props
}: TabButtonProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  if (isAdd) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: isFocused }}
        {...props}
        style={({ pressed }) => [
          styles.addSlot,
          pressed && styles.pressed,
        ]}>
        <View style={styles.addButtonWrap}>
          <View
            style={[styles.addButtonShadow, { backgroundColor: colors.onPrimaryContainer }]}
          />
          <View
            style={[
              styles.addButton,
              {
                backgroundColor: isFocused ? colors.primaryHover : colors.primary,
                borderColor: colors.onPrimaryContainer,
              },
            ]}>
            <Icon
              size={26}
              color={colors.onPrimary}
              strokeWidth={isFocused ? 2.6 : 2.2}
            />
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      {...props}
      style={({ pressed }) => [
        styles.tab,
        isFocused && { backgroundColor: colors.primaryContainer },
        pressed && styles.pressed,
      ]}>
      <Icon
        size={22}
        color={isFocused ? colors.onPrimaryContainer : colors.onSurfaceVariant}
        strokeWidth={isFocused ? 2.2 : 2}
      />
      <ThemedText
        numberOfLines={1}
        themeColor={isFocused ? 'onPrimaryContainer' : 'onSurfaceVariant'}
        style={styles.label}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  barWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  hiddenBar: {
    display: 'none',
  },
  bar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingHorizontal: Spacing.gutterSm,
    paddingVertical: Spacing.gutterSm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.gutterXs,
    paddingVertical: Spacing.gutterXs,
    borderRadius: BorderRadius.sm,
    minHeight: 50,
  },
  label: {
    fontFamily: 'dm-sans-500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonShadow: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
