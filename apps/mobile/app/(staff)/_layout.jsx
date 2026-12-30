import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../src/components/common/RoleGuard';

// Khung bảo vệ khu vực soát vé, chỉ cho phép vai trò STAFF truy cập
export default function StaffLayout() {
  return (
    <RoleGuard roles={['STAFF']}>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
