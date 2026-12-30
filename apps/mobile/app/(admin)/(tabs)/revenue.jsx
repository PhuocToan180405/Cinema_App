import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFetch } from '../../../src/hooks/useFetch';
import { useCinemaFilter } from '../../../src/hooks/useCinemaFilter';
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
import { SelectField } from '../../../src/components/admin/SelectField';

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Toàn thời gian' },
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày gần đây' },
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
];

// Màn hình thống kê doanh thu, KPI và biểu đồ tỷ trọng bán vé
export default function AdminRevenueScreen() {
  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [chartTab, setChartTab] = useState('day'); // 'day' | 'month' | 'movie' | 'cinema'

  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);
  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);

  const locationFilter = useCinemaFilter(cinemas, { allowAll: true });

  const activeMovieId =
    selectedMovieId !== 'ALL' && movies.some((movie) => movie.id === selectedMovieId)
      ? selectedMovieId
      : 'ALL';

  const hasFilters =
    locationFilter.hasLocationFilter || activeMovieId !== 'ALL' || selectedPeriod !== 'all';

  const statsPath = useMemo(() => {
    const queryParts = [];
    if (locationFilter.activeCinemaId !== 'ALL') {
      queryParts.push('cinemaId=' + encodeURIComponent(locationFilter.activeCinemaId));
    } else {
      if (locationFilter.activeCity !== 'ALL') {
        queryParts.push('city=' + encodeURIComponent(locationFilter.activeCity));
      }
      if (locationFilter.activeWard !== 'ALL') {
        queryParts.push('ward=' + encodeURIComponent(locationFilter.activeWard));
      }
    }
    if (activeMovieId !== 'ALL') {
      queryParts.push('movieId=' + encodeURIComponent(activeMovieId));
    }
    if (selectedPeriod !== 'all') {
      queryParts.push('period=' + encodeURIComponent(selectedPeriod));
    }
    return '/admin/order-stats' + (queryParts.length ? '?' + queryParts.join('&') : '');
  }, [
    locationFilter.activeCity,
    locationFilter.activeWard,
    locationFilter.activeCinemaId,
    activeMovieId,
    selectedPeriod,
  ]);

  const statsQuery = useFetch(statsPath);
  const stats = statsQuery.data;

  const activeMovie = movies.find((movie) => movie.id === activeMovieId);
  const periodLabel =
    PERIOD_OPTIONS.find((periodOption) => periodOption.value === selectedPeriod)?.label || '';

  const scopeParts = [];
  if (locationFilter.activeCinema) {
    scopeParts.push(locationFilter.activeCinema.name);
  } else if (locationFilter.activeWard !== 'ALL') {
    scopeParts.push(locationFilter.activeWard);
  } else if (locationFilter.activeCity !== 'ALL') {
    scopeParts.push(locationFilter.activeCity);
  } else {
    scopeParts.push('Toàn hệ thống');
  }
  if (activeMovie) scopeParts.push(activeMovie.title);
  if (selectedPeriod !== 'all') scopeParts.push(periodLabel);

  let breakdownRows = [];
  if (chartTab === 'day') {
    breakdownRows = stats?.byDay || [];
  } else if (chartTab === 'month') {
    breakdownRows = stats?.byMonth || [];
  } else if (chartTab === 'movie') {
    breakdownRows = stats?.byMovie || [];
  } else {
    breakdownRows = stats?.byCinema || [];
  }
  const maxRevenue = Math.max(1, ...breakdownRows.map((item) => item.revenue || 0));

  // Đặt lại toàn bộ bộ lọc thống kê doanh thu
  function handleResetFilters() {
    locationFilter.resetLocation();
    setSelectedMovieId('ALL');
    setSelectedPeriod('all');
  }

  const summaryCards =
    selectedPeriod === 'all'
      ? [
          {
            label: 'Tổng doanh thu',
            value: stats ? formatMoney(stats.received || 0) : '—',
            subtitle: stats ? `${stats.confirmed || 0} đơn thành công` : '',
          },
          {
            label: 'Hôm nay',
            value: stats ? formatMoney(stats.todayRevenue || 0) : '—',
            subtitle: stats ? `${stats.todayOrders || 0} đơn đã thanh toán` : '',
          },
          {
            label: 'Tháng này',
            value: stats ? formatMoney(stats.monthRevenue || 0) : '—',
            subtitle: stats ? `${stats.monthOrders || 0} đơn đã thanh toán` : '',
          },
          {
            label: 'Vé đã bán',
            value: stats ? `${stats.totalTickets || 0} vé` : '—',
            subtitle: stats ? `TB ${formatMoney(stats.avgTicketPrice || 0)} / vé` : '',
          },
        ]
      : [
          {
            label: `Doanh thu (${periodLabel})`,
            value: stats ? formatMoney(stats.received || 0) : '—',
            subtitle: stats ? `${stats.confirmed || 0} đơn đã thanh toán` : '',
          },
          {
            label: 'Vé đã bán',
            value: stats ? `${stats.totalTickets || 0} vé` : '—',
            subtitle: `Trong ${periodLabel.toLowerCase()}`,
          },
          {
            label: 'Giá vé trung bình',
            value: stats ? formatMoney(stats.avgTicketPrice || 0) : '—',
            subtitle: 'Bình quân mỗi vé',
          },
          {
            label: 'Giá trị TB / đơn',
            value: stats ? formatMoney(stats.avgOrderValue || 0) : '—',
            subtitle: 'Bình quân mỗi đơn mua',
          },
        ];

  return (
    <Screen>
      <Header
        title="Doanh thu"
        subtitle={scopeParts.join(' · ')}
        right={
          hasFilters ? (
            <Pressable onPress={handleResetFilters} style={styles.resetButton}>
              <AppText style={{ fontSize: 11, color: colors.amber, fontFamily: 'BeVietnamMedium' }}>
                Đặt lại
              </AppText>
            </Pressable>
          ) : null
        }
      />

      <Content>
        <View style={styles.filterGrid}>
          <SelectField
            label="Tỉnh / Thành phố"
            value={locationFilter.activeCity}
            options={locationFilter.cityOptions}
            onChange={locationFilter.handleCityChange}
            style={styles.filterColumn}
          />
          <SelectField
            label="Phường / Xã"
            value={locationFilter.activeWard}
            options={locationFilter.wardOptions}
            onChange={locationFilter.handleWardChange}
            style={styles.filterColumn}
          />
        </View>

        <View style={styles.filterGrid}>
          <SelectField
            label="Chi nhánh"
            value={locationFilter.activeCinemaId}
            options={locationFilter.cinemaOptions}
            onChange={locationFilter.handleCinemaChange}
            style={styles.filterColumn}
          />
          <SelectField
            label="Bộ phim"
            value={activeMovieId}
            options={[
              { value: 'ALL', label: 'Tất cả phim' },
              ...movies.map((movie) => ({ value: movie.id, label: movie.title })),
            ]}
            onChange={setSelectedMovieId}
            style={styles.filterColumn}
          />
        </View>

        <SelectField
          label="Kỳ thống kê"
          value={selectedPeriod}
          options={PERIOD_OPTIONS}
          onChange={setSelectedPeriod}
          style={{ marginBottom: 4 }}
        />

        {statsQuery.error && <MessageBox error>{statsQuery.error}</MessageBox>}

        <View style={styles.summaryGrid}>
          {summaryCards.map((cardItem) => (
            <View key={cardItem.label} style={styles.summaryCard}>
              <AppText numberOfLines={1} style={[commonStyles.mutedText, { fontSize: 10 }]}>
                {cardItem.label}
              </AppText>
              <AppText
                style={{
                  fontSize: 16,
                  fontFamily: 'BeVietnamSemi',
                  color: colors.amber,
                  marginTop: 5,
                }}
              >
                {cardItem.value}
              </AppText>
              {Boolean(cardItem.subtitle) && (
                <AppText style={[commonStyles.mutedText, { fontSize: 9.5, marginTop: 4 }]}>
                  {cardItem.subtitle}
                </AppText>
              )}
            </View>
          ))}
        </View>

        <View style={styles.analyticsCard}>
          <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 14 }}>
            Phân tích doanh thu
          </AppText>

          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, marginBottom: 14 }}>
            {[
              { key: 'day', label: 'Ngày' },
              { key: 'month', label: 'Tháng' },
              { key: 'movie', label: 'Phim' },
              { key: 'cinema', label: 'Chi nhánh' },
            ].map((tab) => (
              <Chip
                key={tab.key}
                active={chartTab === tab.key}
                onPress={() => setChartTab(tab.key)}
                style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}
              >
                {tab.label}
              </Chip>
            ))}
          </View>

          {statsQuery.loading && !stats ? (
            <LoadingView />
          ) : breakdownRows.length === 0 ? (
            <AppText style={commonStyles.mutedText}>
              Chưa có dữ liệu doanh thu khớp với bộ lọc đang chọn.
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
                        {row.sharePercent > 0 ? ` (${row.sharePercent}%)` : ''}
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
  resetButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#594329',
    backgroundColor: '#282117',
  },
  filterGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  filterColumn: {
    flex: 1,
    marginBottom: 10,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryCard: {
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
