import React from 'react';
import { Tabs } from 'expo-router';
import { BottomTabs } from '../../src/components/common/BottomTabs';
import { colors } from '../../src/theme/colors';

export default function CustomerTabsLayout() {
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
