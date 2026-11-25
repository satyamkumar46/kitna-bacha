export interface AppColors {
  // Surfaces
  background: string;
  surface: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  modalBg: string;
  overlay: string;

  // Borders & dividers
  border: string;
  borderSubtle: string;
  divider: string;

  // Brand / Primary
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  primaryBorder: string;
  onPrimary: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textSubtle: string;
  placeholder: string;

  // Semantic accents
  success: string;
  successBg: string;
  successText: string;
  warning: string;
  warningBg: string;
  warningText: string;
  danger: string;
  dangerBg: string;
  dangerText: string;
  infoBg: string;
  infoText: string;

  // Inputs & pills
  inputBg: string;
  inputBorder: string;
  pillBg: string;
  pillBorder: string;
  pillSelectedBg: string;
  pillSelectedBorder: string;
  pillSelectedText: string;

  // Tab bar
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;

  // Icon & decorative
  iconMuted: string;
  trackBg: string;
  shadow: string;
}

export const lightColors: AppColors = {
  background: '#FAF9FE',
  surface: '#FFFFFF',
  surfaceSecondary: '#F8FAFC',
  surfaceElevated: '#FFFFFF',
  modalBg: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.45)',

  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  divider: '#E5E7EB',

  primary: '#075246',
  primaryDark: '#063D34',
  primaryLight: '#0D5C4E',
  primarySoft: '#CCFBF1',
  primaryBorder: '#075246',
  onPrimary: '#FFFFFF',

  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',
  placeholder: '#9CA3AF',

  success: '#10B981',
  successBg: '#ECFDF5',
  successText: '#059669',
  warning: '#F59E0B',
  warningBg: '#FFFBEB',
  warningText: '#D97706',
  danger: '#EF4444',
  dangerBg: '#FEF2F2',
  dangerText: '#DC2626',
  infoBg: '#F0FDF4',
  infoText: '#075246',

  inputBg: '#FFFFFF',
  inputBorder: '#E5E7EB',
  pillBg: '#FFFFFF',
  pillBorder: '#E2E8F0',
  pillSelectedBg: '#CCFBF1',
  pillSelectedBorder: '#075246',
  pillSelectedText: '#075246',

  tabBarBg: '#FFFFFF',
  tabBarBorder: '#F1F5F9',
  tabActive: '#075246',
  tabInactive: '#94A3B8',

  iconMuted: '#64748B',
  trackBg: '#E2E8F0',
  shadow: '#000000',
};

export const darkColors: AppColors = {
  background: '#0B1220',
  surface: '#111A2E',
  surfaceSecondary: '#16213A',
  surfaceElevated: '#1A2742',
  modalBg: '#131E34',
  overlay: 'rgba(0, 0, 0, 0.72)',

  border: '#24324D',
  borderSubtle: '#1B2740',
  divider: '#24324D',

  primary: '#14B8A6',
  primaryDark: '#0D9488',
  primaryLight: '#2DD4BF',
  primarySoft: '#103B38',
  primaryBorder: '#14B8A6',
  onPrimary: '#042320',

  textPrimary: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  placeholder: '#64748B',

  success: '#34D399',
  successBg: '#0B2F26',
  successText: '#6EE7B7',
  warning: '#FBBF24',
  warningBg: '#33250B',
  warningText: '#FCD34D',
  danger: '#F87171',
  dangerBg: '#36151B',
  dangerText: '#FCA5A5',
  infoBg: '#0E2E2B',
  infoText: '#5EEAD4',

  inputBg: '#16213A',
  inputBorder: '#283858',
  pillBg: '#16213A',
  pillBorder: '#283858',
  pillSelectedBg: '#103B38',
  pillSelectedBorder: '#14B8A6',
  pillSelectedText: '#5EEAD4',

  tabBarBg: '#0F172A',
  tabBarBorder: '#1E293B',
  tabActive: '#2DD4BF',
  tabInactive: '#64748B',

  iconMuted: '#94A3B8',
  trackBg: '#24324D',
  shadow: '#000000',
};
