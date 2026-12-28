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
import { SelectField } from '../../../src/components/admin/SelectField';
import { ORDER_STATUS_LABELS } from '../../../src/components/booking/BookingComponents';

export default function AdminOrdersScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const statsQuery = useFetch('/admin/order-stats');
  const ordersPath =
    '/admin/orders?q=' +
    encodeURIComponent(searchText) +
    (statusFilter ? '&status=' + statusFilter : '');
  const ordersQuery = useFetch(ordersPath, []);

  const orders = ordersQuery.data || [];
  const stats = statsQuery.data;

  const statusOptions = [
    { value: '', label: 'Tất cả' },
    { value: 'PENDING_PAYMENT', label: ORDER_STATUS_LABELS.PENDING_PAYMENT },
    { value: 'CONFIRMED', label: ORDER_STATUS_LABELS.CONFIRMED },
    { value: 'EXPIRED', label: ORDER_STATUS_LABELS.EXPIRED },
    { value: 'CANCELLED', label: ORDER_STATUS_LABELS.CANCELLED },
  ];

  return (
    <Screen>
      <Header title="Đơn vé" subtitle="Tra cứu đơn hàng & doanh thu" />

      <Content>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { label: 'Tổng đơn', value: stats ? String(stats.orders) : '—' },
            { label: 'Đã thanh toán', value: stats ? String(stats.confirmed) : '—' },
            { label: 'Doanh thu', value: stats ? formatMoney(stats.received) : '—' },
          ].map((item) => (
            <View
              key={item.label}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              }}
            >
              <AppText style={{ fontSize: 16, fontFamily: 'BeVietnamSemi', color: colors.amber }}>
                {item.value}
              </AppText>
              <AppText style={[commonStyles.mutedText, { marginTop: 4, fontSize: 9 }]}>
                {item.label}
              </AppText>
            </View>
          ))}
        </View>

        <FormInput
          label="Tìm đơn hoặc khách hàng"
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Mã đơn, tên hoặc email"
        />

        <SelectField
          label="Trạng thái"
          value={statusFilter}
          options={statusOptions}
          onChange={setStatusFilter}
        />

        <AppText style={[commonStyles.heading, { fontSize: 15 }]}>Danh sách đơn gần đây</AppText>

        {ordersQuery.loading && orders.length === 0 ? (
          <LoadingView />
        ) : ordersQuery.error ? (
          <MessageBox error>{ordersQuery.error}</MessageBox>
        ) : orders.length === 0 ? (
          <MessageBox>Chưa có đơn hàng nào.</MessageBox>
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
                <AppText style={{ color: colors.amber, fontSize: 10 }}>
                  {ORDER_STATUS_LABELS[order.status] || order.status}
                </AppText>
              </View>
              <AppText style={[commonStyles.mutedText, { marginVertical: 8 }]}>
                {order.customerName} · {order.snapshot.cinemaName}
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
                <AppText style={{ fontFamily: 'BeVietnamSemi' }}>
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
