# Design System & Notes (Google Stitch Reference)

This document holds the shared design rules, tokens, and integration notes for the Duitku Google Stitch exports. The Stitch HTML exports are the visual source of truth for UI refinement (Phase 7 of the development plan).

## Current Project Tokens

Colors:

- `primary`: `#7A492E`
- `on-primary`: `#F3EFE4`
- `primary-hover`: `#5E3620`
- `primary-container`: `#DFD8C8`
- `on-primary-container`: `#1C1815`
- `brand-container`: `#29211C`
- `on-brand-container`: `#F3EFE4`
- `surface`: `#EAE4D7`
- `on-surface`: `#1C1815`
- `surface-container`: `#F3EFE4`
- `on-surface-variant`: `#5E564E`
- `outline`: `#C7BEB0`
- `outline-variant`: `#D6CEC0`
- `income`: `#1E563D`
- `on-income`: `#F3EFE4`
- `income-container`: `#DCE5DC`
- `on-income-container`: `#1E563D`
- `expense`: `#AD3E26`
- `on-expense`: `#F3EFE4`
- `expense-container`: `#EADAD3`
- `on-expense-container`: `#AB3D26`
- `chart-pine`: `#244F3C`
- `chart-terracotta`: `#B55233`
- `chart-ochre`: `#C2882B`
- `chart-slate`: `#395B73`
- `chart-taupe`: `#7D7368`

Border radius:

- `sm`: `4px`
- `DEFAULT` / `md`: `6px`
- `lg`: `8px`
- `full`: `9999px`

Spacing:

- `gutter-xs`: `4px`
- `gutter-sm`: `8px`
- `gutter-md`: `16px`
- `gutter-lg`: `24px`
- `gutter-xl`: `32px`
- `section`: `24px`
- `page-margin`: `16px`

Font families:

- `display` / `headline`: `"Instrument Serif", sans-serif`
- `title` / `body` / `label`: `"DM Sans", sans-serif`
- `amount`: `"IBM Plex Mono", sans-serif`

Font sizes:

- `display-lg`: 40px, lineHeight 44px, letterSpacing -0.4px
- `headline-lg`: 28px, lineHeight 34px, letterSpacing -0.4px
- `headline-md`: 24px, lineHeight 28px, letterSpacing -0.4px
- `title-lg`: 18px, lineHeight 24px, letterSpacing -0.15px
- `title-md`: 15px, lineHeight 20px
- `amount-lg`: 28px, lineHeight 34px, letterSpacing -0.5px
- `amount-md`: 14px, lineHeight 20px, letterSpacing -0.2px
- `body-md`: 14px, lineHeight 20px
- `body-sm`: 12px, lineHeight 16px
- `label-lg`: 14px, lineHeight 20px
- `label-sm`: 12px, lineHeight 16px

Transition tokens:

- `state-change`: duration 120ms
- `surface-enter`: duration 220ms
- `surface-exit`: duration 150ms
- `state-change`: delay 0ms, timing `ease-out`
- `surface-enter`: delay 0ms, timing `cubic-bezier(0.2, 0, 0, 1)`
- `surface-exit`: delay 0ms, timing `cubic-bezier(0.3, 0, 1, 1)`

## Stitch Reference Structure

The raw Google Stitch HTML exports are kept in `design-reference/google-stitch/`, one subfolder per screen:

- `home-dashboard/HomeDashboard.html`
- `transaction-history/TransactionHistory.html`
- `add-expense/AddExpense.html`
- `add-income/AddIncome.html`
- `reports-analytics/ReportsAnalytics.html`
- `settings/Settings.html`

## Integration Notes

- The Stitch exports are the visual source of truth; use them to refine the RN implementation in `src/app/` without rebuilding completed functionality.
- The RN design tokens in `src/constants/theme.ts` mirror the tokens listed above.
- Keep raw Stitch exports untranslated; translate only production-ready assets into the app.
