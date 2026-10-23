import { useNavigation } from '@react-navigation/native';
import type { AppNavigationProp } from './types';

export { default as RootNavigator } from './RootNavigator';
export * from './types';

export const useAppNavigation = () => useNavigation<AppNavigationProp>();