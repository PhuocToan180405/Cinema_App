import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { Chip } from '../../../src/components/common/Chip';
import { FormInput } from '../../../src/components/admin/AdminFormScreen';
import { SelectField } from '../../../src/components/admin/SelectField';
import { ORDER_STATUS_LABELS } from '../../../src/components/booking/BookingComponents';

export default function AdminOrdersScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [chartTab, setChartTab] = useState('day'); // 'day' | 'month' | 'movie'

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
    { value: 'CONFIRMED', label: ORDER_STATUS_LABELS.CONFIRMED },
    { value: 'PENDING_PAYMENT', label: ORDER_STATUS_LABELS.PENDING_PAYMENT },
  ];

  const breakdownRows =
    chartTab === 'day'
      ? stats?.byDay || []
      : chartTab === 'month'
        ? stats?.byMonth || []
        : stats?.byMovie || [];
  const maxRevenue = Math.max(1, ...breakdownRows.map((item) => item.revenue || 0));

  return (
    <Screen>
      <Header title="Đơn vé & Doanh thu" subtitle="Thống kê theo ngày, tháng, phim & tra cứu đơn" />

      <Content>
        <View style={styles.kpiGrid}>
          {[
            {
              label: 'Hôm nay',
              value: stats ? formatMoney(stats.todayRevenue || 0) : '—',
              sub: stats ? `${stats.todayOrders || 0} đơn đã thanh toán` : '',
            },
            {
              label: 'Tháng này',
              value: stats ? formatMoney(stats.monthRevenue || 0) : '—',
              sub: stats ? `${stats.monthOrders || 0} đơn đã thanh toán` : '',
            },
            {
              label: 'Tổng doanh thu',
              value: stats ? formatMoney(stats.received || 0) : '—',
              sub: stats ? `${stats.confirmed || 0} đơn thành công` : '',
            },
            {
              label: 'Tổng đơn đang có',
              value: stats ? String(stats.orders || 0) : '—',
              sub: 'Đã thanh toán & chờ trả',
            },
          ].map((item) => (
            <View key={item.label} style={styles.kpiCard}>
              <AppText style={[commonStyles.mutedText, { fontSize: 10 }]}>{item.label}</AppText>
              <AppText
                style={{
                  fontSize: 16,
                  fontFamily: 'BeVietnamSemi',
                  color: colors.amber,
                  marginTop: 5,
                }}
              >
                {item.value}
              </AppText>
              {Boolean(item.sub) && (
                <AppText style={[commonStyles.mutedText, { fontSize: 9.5, marginTop: 4 }]}>
                  {item.sub}
                </AppText>
              )}
            </View>
          ))}
        </View>

        <View style={styles.analyticsCard}>
          <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 14 }}>
            Thống kê doanh thu
          </AppText>

          <View style={{ flexDirection: 'row', gap: 7, marginTop: 10, marginBottom: 14 }}>
            {[
              { key: 'day', label: 'Theo ngày' },
              { key: 'month', label: 'Theo tháng' },
              { key: 'movie', label: 'Theo phim' },
            ].map((tab) => (
              <Chip
                key={tab.key}
                active={chartTab === tab.key}
                onPress={() => setChartTab(tab.key)}
                style={{ flex: 1, alignItems: 'center' }}
              >
                {tab.label}
              </Chip>
            ))}
          </View>

          {statsQuery.loading && !stats ? (
            <LoadingView />
          ) : breakdownRows.length === 0 ? (
            <AppText style={commonStyles.mutedText}>
              Chưa có đơn hàng đã thanh toán để thống kê.
            </AppText>
          ) : (
            <View style={{ gap: 12 }}>
              {breakdownRows.map((row) => {
                const widthPercent = Math.max(6, Math.round((row.revenue / maxRevenue) * 100));
                return (
                  <View key={row.key} style={{ gap: 5 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <AppText
                        numberOfLines={1}
                        style={{ flex: 1, fontSize: 12, fontFamily: 'BeVietnamMedium' }}
                      >
                        {row.label}
                      </AppText>
                      <AppText
                        style={{ fontSize: 12, fontFamily: 'BeVietnamSemi', color: colors.amber }}
                      >
                        {formatMoney(row.revenue)}
                      </AppText>
                    </View>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${widthPercent}%` }]} />
                    </View>
                    <AppText style={[commonStyles.mutedText, { fontSize: 10 }]}>
                      {row.orders} đơn · {row.tickets} vé
                    </AppText>
                  </View>
                );
              })}
            </View>
          )}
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

const styles = StyleSheet.create({
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiCard: {
    width: '48.5%',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  analyticsCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  barTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#222834',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.amber,
  },
});
