import {
  Tabs,
  TabList,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { Home, History, PieChart, Plus, Settings } from 'lucide-react-native';
import type { Href } from 'expo-router';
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
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <BottomTabBar>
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

type BottomTabBarProps = ComponentProps<typeof View>;

function BottomTabBar({ children, style, ...props }: BottomTabBarProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barWrapper,
        { paddingBottom: Math.max(insets.bottom, Spacing.two) },
      ]}
      {...props}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outlineVariant,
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
        <View
          style={[
            styles.addButton,
            {
              backgroundColor: isFocused ? colors.primaryHover : colors.primary,
              borderColor: isFocused ? colors.primaryContainer : colors.outlineVariant,
              shadowColor: colors.brandContainer,
            },
            isFocused && styles.addButtonFocused,
          ]}>
          <Icon
            size={26}
            color={colors.onPrimary}
            strokeWidth={isFocused ? 2.8 : 2.4}
          />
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
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      <View
        style={[
          styles.iconPill,
          isFocused && { backgroundColor: colors.primaryContainer },
        ]}>
        <Icon
          size={21}
          color={isFocused ? colors.primary : colors.onSurfaceVariant}
          strokeWidth={isFocused ? 2.4 : 2}
        />
      </View>
      <ThemedText
        numberOfLines={1}
        themeColor={isFocused ? 'primary' : 'onSurfaceVariant'}
        style={[styles.label, isFocused && styles.labelFocused]}>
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
    paddingHorizontal: Spacing.three,
  },
  bar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: Spacing.one,
    minHeight: 48,
  },
  iconPill: {
    width: 40,
    height: 26,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: 'dm-sans',
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.2,
  },
  labelFocused: {
    fontFamily: 'dm-sans-600',
  },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginTop: -22,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  addButtonFocused: {
    transform: [{ scale: 1.08 }],
    shadowOpacity: 0.32,
  },
  pressed: {
    opacity: 0.75,
  },
});
