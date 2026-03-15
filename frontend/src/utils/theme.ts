export const COLORS = {
  // Backgrounds
  bg: '#FAF8FF',
  bgSecondary: '#F0F9FF',
  bgTertiary: '#FFF7F7',
  bgExecute: '#0F0F1A',
  card: 'rgba(255,255,255,0.85)',
  overlay: 'rgba(15,15,26,0.6)',

  // Brand
  violet: '#A78BFA',
  violetLight: '#C4B5FD',
  blue: '#7DD3FC',
  coral: '#FCA5A5',
  mint: '#86EFAC',
  yellow: '#FDE68A',

  // Text
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textWhite: '#FFFFFF',
  textAccent: '#A78BFA',
  textDark: '#3B0764',

  // Borders
  borderCard: 'rgba(167,139,250,0.15)',
  borderDefault: 'rgba(0,0,0,0.05)',

  // Nav
  navActive: '#A78BFA',
  navInactive: '#CBD5E1',
};

export const FONTS = {
  heading: 'PlusJakartaSans-Bold',
  body: 'Inter-Regular',
  mono: 'SpaceMono-Regular',
};

export const SPACING = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  s: 8,
  m: 12,
  l: 20,
  pill: 50,
};

export const SHADOW = {
  card: {
    shadowColor: '#A78BFA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  glow: {
    shadowColor: '#A78BFA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const GRADIENTS = {
  page: ['#FAF8FF', '#F0F9FF', '#FFF7F7'] as const,
  primary: ['#A78BFA', '#7DD3FC'] as const,
  coral: ['#FCA5A5', '#FECACA'] as const,
  mint: ['#86EFAC', '#A7F3D0'] as const,
  breathing: ['#EDE9FE', '#DBEAFE'] as const,
  grounding: ['#D1FAE5', '#ECFDF5'] as const,
  focus: ['#FEF3C7', '#FEF9C3'] as const,
  mindfulness: ['#FCE7F3', '#EDE9FE'] as const,
  movement: ['#FEE2E2', '#FEF3C7'] as const,
  recovery: ['#E0F2FE', '#EDE9FE'] as const,
};

export const agencyScoreColor = (score: number): string => {
  if (score <= 30) return '#FCA5A5';
  if (score <= 60) return '#FDE68A';
  if (score <= 80) return '#7DD3FC';
  return '#86EFAC';
};
