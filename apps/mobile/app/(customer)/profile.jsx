import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { Content, Header, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { MenuItem } from '../../src/components/common/MenuItem';
import { ProfileForm } from '../../src/components/account/ProfileForm';
import { ChangePasswordForm } from '../../src/components/account/ChangePasswordForm';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut, notice } = useAuth();
  const [activePanel, setActivePanel] = useState('');

  const menuItems = [
    { icon: 'user', title: 'Thông tin cá nhân' },
    { icon: 'lock', title: 'Đổi mật khẩu' },
  ];

  async function handleLogout() {
    await signOut();
    router.replace('/');
  }

  return (
    <Screen>
      <Header title="Tài khoản" subtitle="Quản lý thông tin cá nhân của bạn" />

      <Content>
        {Boolean(notice) && <MessageBox>{notice}</MessageBox>}

        <View style={commonStyles.profileHeader}>
          <View style={commonStyles.avatarCircle}>
            {user ? (
              <AppText style={{ fontSize: 22, color: colors.amber, fontFamily: 'BeVietnamSemi' }}>
                {user.name[0]}
              </AppText>
            ) : (
              <AppIcon name="user" color={colors.amber} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ fontSize: 19, fontFamily: 'BeVietnamBold' }}>
              {user ? user.name : 'Chào bạn!'}
            </AppText>
            <AppText style={{ fontSize: 11, color: colors.muted, marginTop: 6 }}>
              {user ? user.email : 'Đăng nhập để đặt vé và nhận vé QR nhanh chóng.'}
            </AppText>
          </View>
        </View>

        {!user && (
          <AppButton
            title="Đăng nhập / Đăng ký"
            onPress={() => router.push('/login')}
            style={{ marginBottom: 18 }}
          />
        )}

        <View style={commonStyles.menuList}>
          {menuItems.map((item, index) => (
            <MenuItem
              key={item.title}
              icon={item.icon}
              title={item.title}
              last={index === menuItems.length - 1}
              onPress={() => {
                if (!user) {
                  router.push('/login');
                } else {
                  setActivePanel(item.title);
                }
              }}
            />
          ))}
        </View>

        {hasRole(user, 'ADMIN') && (
          <AppButton
            title="Vào khu quản trị (Admin)"
            icon="shield"
            onPress={() => router.push('/(admin)/(tabs)/dashboard')}
            style={{ marginTop: 18 }}
          />
        )}

        {hasRole(user, 'STAFF', 'ADMIN') && (
          <AppButton
            secondary
            title="Vào khu kiểm vé QR (Nhân viên)"
            icon="qr"
            onPress={() => router.push('/(staff)/check-in')}
            style={{ marginTop: 12 }}
          />
        )}

        {Boolean(user) && (
          <AppButton
            secondary
            title="Đăng xuất"
            icon="logout"
            onPress={handleLogout}
            style={{ marginTop: 22 }}
          />
        )}
      </Content>

      <BottomSheet
        title={activePanel}
        visible={Boolean(activePanel)}
        onClose={() => setActivePanel('')}
      >
        {activePanel === 'Thông tin cá nhân' && user && <ProfileForm />}
        {activePanel === 'Đổi mật khẩu' && user && <ChangePasswordForm />}
      </BottomSheet>
    </Screen>
  );
}
