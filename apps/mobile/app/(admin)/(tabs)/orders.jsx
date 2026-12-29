import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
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

export default function AdminOrdersScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [selectedCinemaId, setSelectedCinemaId] = useState('ALL');
  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);
  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);

  const availableCities = useMemo(
    () =>
      [...new Set(cinemas.map((c) => c.city).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
    [cinemas],
  );
  const activeCity =
    selectedCity !== 'ALL' && availableCities.includes(selectedCity) ? selectedCity : 'ALL';

  const availableWards = useMemo(() => {
    const cityCinemas =
      activeCity === 'ALL' ? cinemas : cinemas.filter((c) => c.city === activeCity);
    return [...new Set(cityCinemas.map((c) => c.ward).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi'),
    );
  }, [cinemas, activeCity]);
  const activeWard =
    selectedWard !== 'ALL' && availableWards.includes(selectedWard) ? selectedWard : 'ALL';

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
    Boolean(searchText.trim()) ||
    activeCity !== 'ALL' ||
    activeWard !== 'ALL' ||
    activeCinemaId !== 'ALL' ||
    activeMovieId !== 'ALL' ||
    selectedPeriod !== 'all';

  const ordersPath = useMemo(() => {
    const query = [];
    if (searchText.trim()) query.push('q=' + encodeURIComponent(searchText.trim()));
    if (activeCinemaId !== 'ALL') {
      query.push('cinemaId=' + encodeURIComponent(activeCinemaId));
    } else {
      if (activeCity !== 'ALL') query.push('city=' + encodeURIComponent(activeCity));
      if (activeWard !== 'ALL') query.push('ward=' + encodeURIComponent(activeWard));
    }
    if (activeMovieId !== 'ALL') query.push('movieId=' + encodeURIComponent(activeMovieId));
    if (selectedPeriod !== 'all') query.push('period=' + encodeURIComponent(selectedPeriod));
    return '/admin/orders' + (query.length ? '?' + query.join('&') : '');
  }, [searchText, activeCity, activeWard, activeCinemaId, activeMovieId, selectedPeriod]);

  const ordersQuery = useFetch(ordersPath, []);
  const orders = ordersQuery.data || [];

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
    setSearchText('');
    setSelectedCity('ALL');
    setSelectedWard('ALL');
    setSelectedCinemaId('ALL');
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
            <Pressable onPress={handleResetFilters} style={styles.resetBtn}>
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
