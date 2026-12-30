import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';

/**
 * Layout height of the floating bottom tab bar:
 * 2px border + 16px vertical padding + 49px tallest tab item.
 */
export const TAB_BAR_HEIGHT = 68;

/**
 * Bottom content inset that keeps scrollable content clear of the fixed tab
 * bar and the Android/iOS system navigation area.
 */
export function useBottomContentPadding(): number {
  const insets = useSafeAreaInsets();
  const tabBarOffset = Math.max(insets.bottom, Spacing.two) + TAB_BAR_HEIGHT;
  return tabBarOffset + Spacing.four;
}
