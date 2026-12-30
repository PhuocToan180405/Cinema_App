import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { LoadingView, Screen } from '../src/components/common/ScreenLayout';

// Khai báo toàn bộ cây điều hướng màn hình và chặn vào app khi chưa xác minh email
function AppRoutes() {
  const { isReady, user } = useAuth();
  const needsEmailVerification = Boolean(user?.requiresEmailVerification);

  if (!isReady) {
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  }

  return (
    <Stack
      key={user?.id || 'guest'}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0B0D12' } }}
    >
      <Stack.Protected guard={needsEmailVerification}>
        <Stack.Screen name="verify-email" options={{ gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!needsEmailVerification}>
        <Stack.Screen name="(customer)" />
        <Stack.Screen name="login" options={{ presentation: 'modal' }} />
        <Stack.Screen name="movie/[id]" />
        <Stack.Screen name="seats/[id]" />
        <Stack.Screen name="orders/[id]" />
        <Stack.Screen name="ticket/[id]" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(staff)" />
      </Stack.Protected>
    </Stack>
  );
}

// Component gốc của ứng dụng: nạp bộ font chữ và bọc AuthProvider
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BeVietnam: require('../assets/fonts/font-1.ttf'),
    BeVietnamMedium: require('../assets/fonts/font-2.ttf'),
    BeVietnamSemi: require('../assets/fonts/font-3.ttf'),
    BeVietnamBold: require('../assets/fonts/font-4.ttf'),
    BeVietnamHeavy: require('../assets/fonts/font-5.ttf'),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  }

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <AppRoutes />
    </AuthProvider>
  );
}
