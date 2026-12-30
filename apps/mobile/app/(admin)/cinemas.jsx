import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { AdminFormScreen, adminFormStyles } from '../../src/components/admin/AdminFormScreen';

// Màn hình liệt kê toàn bộ chi nhánh rạp và số phòng chiếu
export default function AdminCinemasScreen() {
  const router = useRouter();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const cinemas = cinemasQuery.data || [];

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/more"
      title="Rạp & phòng chiếu"
      subtitle="Danh sách các chi nhánh"
    >
      <View style={{ gap: 13 }}>
        {cinemasQuery.loading && cinemas.length === 0 ? (
          <LoadingView />
        ) : cinemasQuery.error ? (
          <MessageBox error>{cinemasQuery.error}</MessageBox>
        ) : (
          cinemas.map((cinema) => (
            <View key={cinema.id} style={adminFormStyles.card}>
              <View style={commonStyles.row}>
                <AppIcon name="building" color={colors.amber} />
                <AppText style={{ fontFamily: 'BeVietnamSemi', flex: 1 }}>{cinema.name}</AppText>
              </View>
              <AppText style={[commonStyles.mutedText, { marginTop: 5 }]}>
                {[cinema.address, cinema.ward, cinema.city].filter(Boolean).join(', ')}
              </AppText>
              <View
                style={[
                  commonStyles.row,
                  {
                    justifyContent: 'space-between',
                    borderTopWidth: 1,
                    borderColor: colors.border,
                    marginTop: 12,
                    paddingTop: 11,
                  },
                ]}
              >
                <AppText style={[commonStyles.mutedText, { flex: 1 }]}>
                  {cinema.rooms} phòng · {cinema.isActive ? 'Đang hoạt động' : 'Tạm đóng'}
                </AppText>
                <AppButton
                  secondary
                  title="Quản lý"
                  onPress={() =>
                    router.push({ pathname: '/(admin)/cinema-form', params: { id: cinema.id } })
                  }
                />
              </View>
            </View>
          ))
        )}

        <AppButton
          secondary
          title="Thêm chi nhánh mới"
          icon="plus"
          onPress={() => router.push('/(admin)/cinema-form')}
        />
      </View>
    </AdminFormScreen>
  );
}
