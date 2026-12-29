import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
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

export default function AdminRevenueScreen() {
  const [chartTab, setChartTab] = useState('day'); // 'day' | 'month' | 'movie'
  const statsQuery = useFetch('/admin/order-stats');
  const stats = statsQuery.data;

  const breakdownRows =
    chartTab === 'day'
      ? stats?.byDay || []
      : chartTab === 'month'
        ? stats?.byMonth || []
        : stats?.byMovie || [];
  const maxRevenue = Math.max(1, ...breakdownRows.map((item) => item.revenue || 0));

  return (
    <Screen>
      <Header title="Doanh thu" subtitle="Thống kê theo ngày, tháng & từng bộ phim" />

      <Content>
        {statsQuery.error && <MessageBox error>{statsQuery.error}</MessageBox>}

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
              label: 'Tổng vé đã bán',
              value: stats ? String(stats.totalTickets || 0) : '—',
              sub: stats ? `Trên ${stats.confirmed || 0} đơn đã thanh toán` : '',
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
            Chi tiết doanh thu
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
