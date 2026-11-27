import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { TabBar } from '../components/TabBar';
import { useAuth } from '../store/authStore';
import { useTheme } from '../theme/ThemeContext';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignupScreen } from '../screens/auth/SignupScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { HomeScreen } from '../screens/main/HomeScreen';
import { SettingsScreen } from '../screens/main/SettingsScreen';
import { ProductsScreen } from '../screens/main/ProductsScreen';
import { ProductFormScreen } from '../screens/main/ProductFormScreen';
import { StockInScreen } from '../screens/main/StockInScreen';
import { LabelsScreen } from '../screens/main/LabelsScreen';
import { SellScreen } from '../screens/main/SellScreen';
import { CheckoutScreen } from '../screens/main/CheckoutScreen';
import { ReceiptScreen } from '../screens/main/ReceiptScreen';
import { SalesScreen } from '../screens/main/SalesScreen';
import { ExpensesScreen } from '../screens/main/ExpensesScreen';
import { ProfitScreen } from '../screens/main/ProfitScreen';
import { ShopProfileScreen } from '../screens/main/ShopProfileScreen';
import { ScannerScreen } from '../screens/main/ScannerScreen';
import { ProductDetailScreen } from '../screens/main/ProductDetailScreen';
import { KhataScreen } from '../screens/main/KhataScreen';
import { CheckItemScreen } from '../screens/main/CheckItemScreen';
import { CustomerKhataScreen } from '../screens/main/CustomerKhataScreen';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const MainTabs = () => {
  const { t } = useTranslation();
  return (
    <Tabs.Navigator
      tabBar={props => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="Products" component={ProductsScreen} options={{ title: t('tabs.products') }} />
      <Tabs.Screen name="Sell" component={SellScreen} options={{ title: t('tabs.sell') }} />
      <Tabs.Screen name="Profit" component={ProfitScreen} options={{ title: t('tabs.profit') }} />
      <Tabs.Screen name="Settings" component={SettingsScreen} options={{ title: t('tabs.settings') }} />
    </Tabs.Navigator>
  );
};

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 240 }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
    <Stack.Screen name="Forgot" component={ForgotPasswordScreen} />
  </Stack.Navigator>
);

const AppStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 240 }}>
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="ProductForm" component={ProductFormScreen} />
    <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
    <Stack.Screen name="Khata" component={KhataScreen} />
    <Stack.Screen name="CheckItem" component={CheckItemScreen} />
    <Stack.Screen name="CustomerKhata" component={CustomerKhataScreen} />
    <Stack.Screen name="StockIn" component={StockInScreen} />
    <Stack.Screen name="Labels" component={LabelsScreen} />
    <Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="Receipt" component={ReceiptScreen} />
    <Stack.Screen name="Sales" component={SalesScreen} />
    <Stack.Screen name="Expenses" component={ExpensesScreen} />
    <Stack.Screen name="ShopProfile" component={ShopProfileScreen} />
    <Stack.Screen name="Scanner" component={ScannerScreen} options={{ animation: 'fade_from_bottom' }} />
  </Stack.Navigator>
);

/**
 * Deep links used by the launcher's long-press shortcuts (android/app/src/main/res/xml/shortcuts.xml).
 * Signed-out users simply land on the sign-in screen: those routes don't exist in the auth stack.
 */
const linking: LinkingOptions<any> = {
  prefixes: ['inventorypro://'],
  config: {
    initialRouteName: 'Tabs', // keep the dashboard underneath, so Back works
    screens: {
      Tabs: { screens: { Sell: 'sell' } },
      CheckItem: 'check',
      ProductForm: 'add-product',
      Khata: 'udhaar',
    },
  },
};

export const RootNavigation = () => {
  const { colors, isDark } = useTheme();
  const session = useAuth(s => s.session);
  const base = isDark ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer
      linking={linking}
      theme={{ ...base, colors: { ...base.colors, background: colors.bg, card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary } }}>
      {session ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};
