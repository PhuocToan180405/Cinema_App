import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../src/components/common/RoleGuard';
import { colors } from '../../src/theme/colors';

export const unstable_settings = { anchor: '(tabs)' };

export default function AdminLayout() {
  return (
    <RoleGuard roles={['ADMIN']}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
    </RoleGuard>
  );
}
