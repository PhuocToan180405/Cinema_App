import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { useCinemaFilter } from '../../../src/hooks/useCinemaFilter';
import { colors, commonStyles } from '../../../src/theme/colors';
import { formatDate, formatMoney, formatTime } from '../../../src/utils/format';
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

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Toàn thời gian' },
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày gần đây' },
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
];

// Màn hình tra cứu danh sách đơn vé đã thanh toán kèm bộ lọc
export default function AdminOrdersScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState('all');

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
    Boolean(searchText.trim()) ||
    locationFilter.hasLocationFilter ||
    activeMovieId !== 'ALL' ||
    selectedPeriod !== 'all';

  const ordersPath = useMemo(() => {
    const queryParts = [];
    if (searchText.trim()) {
      queryParts.push('q=' + encodeURIComponent(searchText.trim()));
    }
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
    return '/admin/orders' + (queryParts.length ? '?' + queryParts.join('&') : '');
  }, [
    searchText,
    locationFilter.activeCity,
    locationFilter.activeWard,
    locationFilter.activeCinemaId,
    activeMovieId,
    selectedPeriod,
  ]);

  const ordersQuery = useFetch(ordersPath, []);
  const orders = ordersQuery.data || [];

  // Đặt lại toàn bộ bộ lọc tìm kiếm đơn vé
  function handleResetFilters() {
    setSearchText('');
    locationFilter.resetLocation();
    setSelectedMovieId('ALL');
    setSelectedPeriod('all');
  }

  return (
    <Screen>
      <Header
        title="Đơn vé"
        subtitle="Danh sách đơn vé đã thanh toán"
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
        <FormInput
          label="Tìm đơn hoặc khách hàng"
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Mã đơn, tên hoặc email"
        />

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
          label="Thời gian mua"
          value={selectedPeriod}
          options={PERIOD_OPTIONS}
          onChange={setSelectedPeriod}
          style={{ marginBottom: 4 }}
        />

        <AppText style={[commonStyles.heading, { fontSize: 15 }]}>
          Đơn đã mua ({orders.length})
        </AppText>

        {ordersQuery.loading && orders.length === 0 ? (
          <LoadingView />
        ) : ordersQuery.error ? (
          <MessageBox error>{ordersQuery.error}</MessageBox>
        ) : orders.length === 0 ? (
          <MessageBox>Không có đơn vé nào khớp bộ lọc đang chọn.</MessageBox>
        ) : (
          orders.map((order) => (
            <Pressable
              key={order.id}
              onPress={() =>
                router.push({ pathname: '/(admin)/order-detail', params: { id: order.id } })
              }
              style={styles.orderCard}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 12 }}>
                  {order.code}
                </AppText>
                <AppText style={{ color: colors.muted, fontSize: 10.5 }}>
                  {formatTime(order.createdAt)} · {formatDate(order.createdAt)}
                </AppText>
              </View>
              <AppText style={{ fontSize: 13, fontFamily: 'BeVietnamMedium', marginTop: 6 }}>
                {order.snapshot?.title}
              </AppText>
              <AppText style={[commonStyles.mutedText, { marginTop: 3, marginBottom: 8 }]}>
                {order.customerName} · {order.snapshot?.cinemaName}
                {order.seats ? ` · Ghế ${order.seats}` : ''}
              </AppText>
              <View style={styles.orderFooter}>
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
  orderCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  orderFooter: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
