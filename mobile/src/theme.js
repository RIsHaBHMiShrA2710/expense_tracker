// Premium dark-mode design tokens for the Expense Tracker mobile app

export const colors = {
  // Backgrounds
  bg: {
    primary: '#0F0F1A',
    secondary: '#1A1A2E',
    card: '#1E1E35',
    cardAlt: '#252540',
    elevated: '#2A2A45',
    input: '#16162B',
  },

  // Accent / Brand
  accent: {
    primary: '#10B981',     // Emerald
    primaryLight: '#34D399',
    primaryDark: '#059669',
    gradient: ['#10B981', '#059669'],
  },

  // Status colors
  income: '#10B981',
  incomeLight: 'rgba(16, 185, 129, 0.15)',
  expense: '#EF4444',
  expenseLight: 'rgba(239, 68, 68, 0.15)',
  balance: '#6366F1',
  balanceLight: 'rgba(99, 102, 241, 0.15)',

  // Text
  text: {
    primary: '#F8FAFC',
    secondary: '#94A3B8',
    muted: '#64748B',
    inverse: '#0F172A',
  },

  // Borders / Separators
  border: 'rgba(148, 163, 184, 0.1)',
  borderLight: 'rgba(148, 163, 184, 0.06)',

  // Misc
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.6)',
  error: '#EF4444',
  errorLight: 'rgba(239, 68, 68, 0.1)',

  // Chart palette
  chart: ['#10B981', '#F59E0B', '#EF4444', '#6366F1', '#8B5CF6', '#EC4899'],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const typography = {
  hero: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  h1: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '700' },
  h3: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyBold: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '500' },
  small: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  button: {
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
};
