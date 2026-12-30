import React from 'react';
import { Tabs } from 'expo-router';
import { BottomTabs } from '../../../src/components/common/BottomTabs';
import { colors } from '../../../src/theme/colors';

export const unstable_settings = { anchor: 'dashboard' };

// Bố cục thanh tab đáy gồm 5 mục quản trị chính
export default function AdminTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomTabs {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="movies" options={{ title: 'Phim', cinemaIcon: 'film' }} />
      <Tabs.Screen name="dashboard" options={{ title: 'Lịch chiếu', cinemaIcon: 'calendar' }} />
      <Tabs.Screen name="revenue" options={{ title: 'Doanh thu', cinemaIcon: 'chart' }} />
      <Tabs.Screen name="orders" options={{ title: 'Đơn vé', cinemaIcon: 'ticket' }} />
      <Tabs.Screen name="more" options={{ title: 'Thêm', cinemaIcon: 'menu' }} />
    </Tabs>
  );
}
