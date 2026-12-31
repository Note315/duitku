import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';

/**
 * Layout height of the bottom tab bar:
 * 1px top border + 16px vertical padding + 50px tallest tab item.
 */
export const TAB_BAR_HEIGHT = 67;

/**
 * Bottom content inset that keeps scrollable content clear of the fixed tab
 * bar and the Android/iOS system navigation area.
 */
export function useBottomContentPadding(): number {
  const insets = useSafeAreaInsets();
  const tabBarOffset = insets.bottom + TAB_BAR_HEIGHT;
  return tabBarOffset + Spacing.four;
}
