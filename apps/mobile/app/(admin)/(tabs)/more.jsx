import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { colors, commonStyles } from '../../../src/theme/colors';
import { AppText } from '../../../src/components/common/AppText';
import { AppIcon } from '../../../src/components/common/AppIcon';
import { AppButton } from '../../../src/components/common/AppButton';
import { Content, Header, Screen } from '../../../src/components/common/ScreenLayout';
import { MenuItem } from '../../../src/components/common/MenuItem';

export default function AdminMoreScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  async function handleLogout() {
    await signOut();
    router.replace('/');
  }

  return (
    <Screen>
      <Header title="Khu quản trị" subtitle="Quản lý hệ thống Cinema" />

      <Content>
        <View style={commonStyles.profileHeader}>
          <View style={commonStyles.avatarCircle}>
            <AppIcon name="shield" color={colors.amber} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ fontSize: 19, fontFamily: 'BeVietnamBold' }}>{user?.name}</AppText>
            <AppText style={commonStyles.mutedText}>Quản trị viên hệ thống</AppText>
          </View>
        </View>

        <View style={commonStyles.menuList}>
          <MenuItem
            icon="building"
            title="Rạp & phòng chiếu"
            onPress={() => router.push('/(admin)/cinemas')}
          />
          <MenuItem
            icon="people"
            title="Tài khoản & phân quyền"
            onPress={() => router.push('/(admin)/users')}
          />
          <MenuItem icon="qr" title="Kiểm vé QR" onPress={() => router.push('/(staff)/check-in')} />
          <MenuItem
            icon="film"
            title="Quản lý phim"
            onPress={() => router.navigate('/(admin)/(tabs)/movies')}
          />
          <MenuItem
            icon="star"
            title="Banner sự kiện & ưu đãi"
            onPress={() => router.push('/(admin)/events')}
          />
          <MenuItem
            icon="chart"
            title="Thống kê doanh thu"
            onPress={() => router.navigate('/(admin)/(tabs)/revenue')}
          />
          <MenuItem
            last
            icon="ticket"
            title="Quản lý đơn vé"
            onPress={() => router.navigate('/(admin)/(tabs)/orders')}
          />
        </View>

        <AppButton
          secondary
          title="Về màn hình khách hàng"
          onPress={() => router.replace('/profile')}
          style={{ marginTop: 18 }}
        />
        <AppButton
          secondary
          icon="logout"
          title="Đăng xuất"
          onPress={handleLogout}
          style={{ marginTop: 10 }}
        />
      </Content>
    </Screen>
  );
}
