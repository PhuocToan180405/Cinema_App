import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import { SelectField } from '../../../src/components/admin/SelectField';

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Toàn thời gian' },
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày gần đây' },
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
];

export default function AdminRevenueScreen() {
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [selectedCinemaId, setSelectedCinemaId] = useState('ALL');
  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [chartTab, setChartTab] = useState('day'); // 'day' | 'month' | 'movie' | 'cinema'

  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);
  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);

  // Chỉ hiện các Tỉnh/Thành phố thực sự có chi nhánh
  const availableCities = useMemo(
    () =>
      [...new Set(cinemas.map((c) => c.city).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
    [cinemas],
  );
  const activeCity =
    selectedCity !== 'ALL' && availableCities.includes(selectedCity) ? selectedCity : 'ALL';

  // Chỉ hiện các Phường/Xã có chi nhánh thuộc khu vực đang chọn
  const availableWards = useMemo(() => {
    const cityCinemas =
      activeCity === 'ALL' ? cinemas : cinemas.filter((c) => c.city === activeCity);
    return [...new Set(cityCinemas.map((c) => c.ward).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi'),
    );
  }, [cinemas, activeCity]);
  const activeWard =
    selectedWard !== 'ALL' && availableWards.includes(selectedWard) ? selectedWard : 'ALL';

  // Chỉ hiện các chi nhánh khớp Tỉnh/Thành phố và Phường/Xã
  const filteredCinemas = useMemo(
    () =>
      cinemas.filter((c) => {
        if (activeCity !== 'ALL' && c.city !== activeCity) return false;
        if (activeWard !== 'ALL' && c.ward !== activeWard) return false;
        return true;
      }),
    [cinemas, activeCity, activeWard],
  );
  const activeCinemaId =
    selectedCinemaId !== 'ALL' && filteredCinemas.some((c) => c.id === selectedCinemaId)
      ? selectedCinemaId
      : 'ALL';

  const activeMovieId =
    selectedMovieId !== 'ALL' && movies.some((m) => m.id === selectedMovieId)
      ? selectedMovieId
      : 'ALL';

  const hasFilters =
    activeCity !== 'ALL' ||
    activeWard !== 'ALL' ||
    activeCinemaId !== 'ALL' ||
    activeMovieId !== 'ALL' ||
    selectedPeriod !== 'all';

  const statsPath = useMemo(() => {
    const query = [];
    if (activeCinemaId !== 'ALL') {
      query.push('cinemaId=' + encodeURIComponent(activeCinemaId));
    } else {
      if (activeCity !== 'ALL') query.push('city=' + encodeURIComponent(activeCity));
      if (activeWard !== 'ALL') query.push('ward=' + encodeURIComponent(activeWard));
    }
    if (activeMovieId !== 'ALL') {
      query.push('movieId=' + encodeURIComponent(activeMovieId));
    }
    if (selectedPeriod !== 'all') {
      query.push('period=' + encodeURIComponent(selectedPeriod));
    }
    return '/admin/order-stats' + (query.length ? '?' + query.join('&') : '');
  }, [activeCity, activeWard, activeCinemaId, activeMovieId, selectedPeriod]);

  const statsQuery = useFetch(statsPath);
  const stats = statsQuery.data;

  const activeCinemaObj = filteredCinemas.find((c) => c.id === activeCinemaId);
  const activeMovieObj = movies.find((m) => m.id === activeMovieId);
  const periodLabel = PERIOD_OPTIONS.find((p) => p.value === selectedPeriod)?.label || '';

  const scopeParts = [];
  if (activeCinemaObj) {
    scopeParts.push(activeCinemaObj.name);
  } else if (activeWard !== 'ALL') {
    scopeParts.push(activeWard);
  } else if (activeCity !== 'ALL') {
    scopeParts.push(activeCity);
  } else {
    scopeParts.push('Toàn hệ thống');
  }
  if (activeMovieObj) scopeParts.push(activeMovieObj.title);
  if (selectedPeriod !== 'all') scopeParts.push(periodLabel);

  const breakdownRows =
    chartTab === 'day'
      ? stats?.byDay || []
      : chartTab === 'month'
        ? stats?.byMonth || []
        : chartTab === 'movie'
          ? stats?.byMovie || []
          : stats?.byCinema || [];
  const maxRevenue = Math.max(1, ...breakdownRows.map((item) => item.revenue || 0));

  function handleCityChange(nextCity) {
    setSelectedCity(nextCity);
    setSelectedWard('ALL');
    setSelectedCinemaId('ALL');
  }

  function handleWardChange(nextWard) {
    setSelectedWard(nextWard);
    setSelectedCinemaId('ALL');
  }

  function handleResetFilters() {
    setSelectedCity('ALL');
    setSelectedWard('ALL');
    setSelectedCinemaId('ALL');
    setSelectedMovieId('ALL');
    setSelectedPeriod('all');
  }

  const kpiCards =
    selectedPeriod === 'all'
      ? [
          {
            label: 'Tổng doanh thu',
            value: stats ? formatMoney(stats.received || 0) : '—',
            sub: stats ? `${stats.confirmed || 0} đơn thành công` : '',
          },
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
            label: 'Vé đã bán',
            value: stats ? `${stats.totalTickets || 0} vé` : '—',
            sub: stats ? `TB ${formatMoney(stats.avgTicketPrice || 0)} / vé` : '',
          },
        ]
      : [
          {
            label: `Doanh thu (${periodLabel})`,
            value: stats ? formatMoney(stats.received || 0) : '—',
            sub: stats ? `${stats.confirmed || 0} đơn đã thanh toán` : '',
          },
          {
            label: 'Vé đã bán',
            value: stats ? `${stats.totalTickets || 0} vé` : '—',
            sub: `Trong ${periodLabel.toLowerCase()}`,
          },
          {
            label: 'Giá vé trung bình',
            value: stats ? formatMoney(stats.avgTicketPrice || 0) : '—',
            sub: 'Bình quân mỗi vé',
          },
          {
            label: 'Giá trị TB / đơn',
            value: stats ? formatMoney(stats.avgOrderValue || 0) : '—',
            sub: 'Bình quân mỗi đơn mua',
          },
        ];

  return (
    <Screen>
      <Header
        title="Doanh thu"
        subtitle={scopeParts.join(' · ')}
        right={
          hasFilters ? (
            <Pressable onPress={handleResetFilters} style={styles.resetBtn}>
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
            value={activeCity}
            options={[
              { value: 'ALL', label: 'Tất cả tỉnh/thành' },
              ...availableCities.map((city) => ({ value: city, label: city })),
            ]}
            onChange={handleCityChange}
            style={styles.filterCol}
          />
          <SelectField
            label="Phường / Xã"
            value={activeWard}
            options={[
              { value: 'ALL', label: 'Tất cả phường' },
              ...availableWards.map((ward) => ({ value: ward, label: ward })),
            ]}
            onChange={handleWardChange}
            style={styles.filterCol}
          />
        </View>

        <View style={styles.filterGrid}>
          <SelectField
            label="Chi nhánh"
            value={activeCinemaId}
            options={[
              { value: 'ALL', label: 'Tất cả chi nhánh' },
              ...filteredCinemas.map((c) => ({
                value: c.id,
                label: c.name,
                subtitle: [c.ward, c.city].filter(Boolean).join(', '),
              })),
            ]}
            onChange={setSelectedCinemaId}
            style={styles.filterCol}
          />
          <SelectField
            label="Bộ phim"
            value={activeMovieId}
            options={[
              { value: 'ALL', label: 'Tất cả phim' },
              ...movies.map((m) => ({ value: m.id, label: m.title })),
            ]}
            onChange={setSelectedMovieId}
            style={styles.filterCol}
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

        <View style={styles.kpiGrid}>
          {kpiCards.map((item) => (
            <View key={item.label} style={styles.kpiCard}>
              <AppText numberOfLines={1} style={[commonStyles.mutedText, { fontSize: 10 }]}>
                {item.label}
              </AppText>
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
  resetBtn: {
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
  filterCol: {
    flex: 1,
    marginBottom: 10,
  },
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
