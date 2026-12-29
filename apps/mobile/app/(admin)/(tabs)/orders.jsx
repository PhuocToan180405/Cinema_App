import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { colors, commonStyles } from '../../../src/theme/colors';
import { formatMoney } from '../../../src/utils/format';
import { AppText } from '../../../src/components/common/AppText';
import {
  Content,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../../src/components/common/ScreenLayout';
import { FormInput } from '../../../src/components/admin/AdminFormScreen';

export default function AdminOrdersScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');

  const ordersPath = '/admin/orders?q=' + encodeURIComponent(searchText);
  const ordersQuery = useFetch(ordersPath, []);
  const orders = ordersQuery.data || [];

  return (
    <Screen>
      <Header title="Đơn vé" subtitle="Danh sách đơn vé đã thanh toán" />

      <Content>
        <FormInput
          label="Tìm đơn hoặc khách hàng"
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Mã đơn, tên hoặc email"
        />

        <AppText style={[commonStyles.heading, { fontSize: 15 }]}>
          Đơn đã mua ({orders.length})
        </AppText>

        {ordersQuery.loading && orders.length === 0 ? (
          <LoadingView />
        ) : ordersQuery.error ? (
          <MessageBox error>{ordersQuery.error}</MessageBox>
        ) : orders.length === 0 ? (
          <MessageBox>Chưa có đơn vé đã thanh toán nào.</MessageBox>
        ) : (
          orders.map((order) => (
            <Pressable
              key={order.id}
              onPress={() =>
                router.push({ pathname: '/(admin)/order-detail', params: { id: order.id } })
              }
              style={{
                padding: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 12 }}>
                  {order.code}
                </AppText>
                <AppText style={{ color: colors.success, fontSize: 10 }}>Đã thanh toán</AppText>
              </View>
              <AppText style={{ fontSize: 13, fontFamily: 'BeVietnamMedium', marginTop: 6 }}>
                {order.snapshot?.title}
              </AppText>
              <AppText style={[commonStyles.mutedText, { marginTop: 3, marginBottom: 8 }]}>
                {order.customerName} · {order.snapshot?.cinemaName}
                {order.seats ? ` · Ghế ${order.seats}` : ''}
              </AppText>
              <View
                style={{
                  borderTopWidth: 1,
                  borderColor: colors.border,
                  paddingTop: 10,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}
              >
                <AppText style={{ fontFamily: 'BeVietnamSemi', color: colors.amber }}>
                  {formatMoney(order.total)}
                </AppText>
                <AppText style={commonStyles.mutedText}>Chi tiết →</AppText>
              </View>
            </Pressable>
          ))
        )}
      </Content>
    </Screen>
  );
}
