// The only place for colours, sizes, layers and animation times.
// Sources: PRD 22 and docs/UI_GUIDE.md 1.1 to 1.7.

export const colors = {
  primary: '#7C3AED',
  deepPurple: '#5B21B6',
  violet: '#8B5CF6', // decoration only, never text
  lavender: '#C4B5FD', // decoration only, never text
  lightLavender: '#EDE9FE',
  background: '#F8F7FC',
  white: '#FFFFFF',
  text: '#1F2937',
  secondaryText: '#6B7280',
  border: '#E5E7EB',
  inputBorder: '#8B93A1',
  neutralFill: '#F3F4F6',
  neutralText: '#4B5563',
  // Fills, icons and borders. The Text versions are for words on white.
  success: '#16A34A',
  successText: '#15803D',
  successFill: '#F0FDF4',
  danger: '#DC2626',
  dangerText: '#B91C1C',
  dangerFill: '#FEF2F2',
  warning: '#D97706',
  warningText: '#B45309',
  warningFill: '#FFFBEB',
  info: '#2563EB',
  infoText: '#1D4ED8',
  infoFill: '#EFF6FF',
  backdrop: 'rgba(31, 41, 55, 0.5)',
} as const;

export const gradients = {
  hero: `linear-gradient(135deg, ${colors.lightLavender} 0%, ${colors.background} 100%)`,
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, card: 16, full: 999 } as const;

/** The smallest size of anything that can be tapped. */
export const touchSize = 44;

export const breakpoints = { tablet: 768, desktop: 1024 } as const;
export const contentWidth = 1200;

export const layers = { page: 0, header: 10, bottomBar: 20, sheet: 30, dialog: 40, toast: 50 } as const;

export const fontFamily = 'Inter, Taka, system-ui, sans-serif';

export const textStyles = {
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  cardTitle: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  button: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
} as const;

/** Milliseconds. */
export const durations = { press: 100, change: 150, page: 200, open: 250, close: 180, tick: 400, shimmer: 1200, spin: 800 } as const;

export const curves = { out: 'ease-out', in: 'ease-in', open: 'cubic-bezier(0.2, 0, 0, 1)' } as const;
