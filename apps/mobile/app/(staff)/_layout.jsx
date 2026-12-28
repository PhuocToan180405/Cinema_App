import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../src/components/common/RoleGuard';

export default function StaffLayout() {
  return (
    <RoleGuard roles={['STAFF', 'ADMIN']}>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
