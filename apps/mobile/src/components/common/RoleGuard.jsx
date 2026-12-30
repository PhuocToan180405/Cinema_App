import React from 'react';
import { Redirect, useRouter } from 'expo-router';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../../context/AuthContext';
import { Screen, Header, EmptyState, LoadingView } from './ScreenLayout';

// Kiểm tra quyền truy cập màn hình theo vai trò người dùng
export function RoleGuard({ roles, children }) {
  const { user, isReady } = useAuth();
  const router = useRouter();

  if (!isReady) {
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (!hasRole(user, ...roles)) {
    return (
      <Screen>
        <Header title="Không có quyền truy cập" />
        <EmptyState
          title="Khu vực giới hạn"
          description="Tài khoản của bạn chưa được cấp quyền vào khu vực này."
          actionTitle="Về tài khoản"
          onAction={() => router.replace('/profile')}
        />
      </Screen>
    );
  }

  return children;
}
