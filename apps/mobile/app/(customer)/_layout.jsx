import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { BottomTabs } from '../../src/components/common/BottomTabs';
import { colors } from '../../src/theme/colors';

// Bố cục 4 tab chính cho khách hàng và tự điều hướng Admin/Staff sang khu riêng
export default function CustomerTabsLayout() {
  const { user } = useAuth();

  // Tài khoản quản trị và nhân viên chỉ vào thẳng khu làm việc riêng, không dùng giao diện khách hàng
  if (hasRole(user, 'ADMIN')) {
    return <Redirect href="/(admin)/(tabs)/dashboard" />;
  }
  if (hasRole(user, 'STAFF')) {
    return <Redirect href="/(staff)/check-in" />;
  }

  return (
    <Tabs
      tabBar={(props) => <BottomTabs {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Trang chủ', cinemaIcon: 'home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Khám phá', cinemaIcon: 'search' }} />
      <Tabs.Screen name="chat" options={{ title: 'Trợ lý AI', cinemaIcon: 'spark' }} />
      <Tabs.Screen name="tickets" options={{ title: 'Vé của tôi', cinemaIcon: 'ticket' }} />
      <Tabs.Screen name="profile" options={{ title: 'Tài khoản', cinemaIcon: 'user' }} />
    </Tabs>
  );
}
