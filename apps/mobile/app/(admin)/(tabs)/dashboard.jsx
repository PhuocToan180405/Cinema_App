import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { colors, commonStyles } from '../../../src/theme/colors';
import { formatTime, getDayKey } from '../../../src/utils/format';
import { AppText } from '../../../src/components/common/AppText';
import { AppIcon } from '../../../src/components/common/AppIcon';
import { AppButton } from '../../../src/components/common/AppButton';
import {
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../../src/components/common/ScreenLayout';
import { IconButton } from '../../../src/components/common/IconButton';
import { MoviePoster } from '../../../src/components/movie/MoviePoster';
import { SelectField } from '../../../src/components/admin/SelectField';

function getStatusMeta(status) {
  if (status === 'ON_SALE') {
    return { label: 'Đang bán', color: colors.success };
  }
  if (status === 'CANCELLED') {
    return { label: 'Đã hủy', color: colors.danger };
  }
  return { label: 'Ngừng bán', color: colors.amber };
}

function formatDateHeading(dateKey, todayKey) {
  const dateObj = new Date(dateKey + 'T12:00:00+07:00');
  const weekday = dateObj.getUTCDay();
  const dayLabel =
    dateKey === todayKey ? 'Hôm nay' : weekday === 0 ? 'Chủ nhật' : `Thứ ${weekday + 1}`;
  const dd = dateKey.slice(8, 10);
  const mm = dateKey.slice(5, 7);
  const yyyy = dateKey.slice(0, 4);
  return `${dayLabel} · ${dd}/${mm}/${yyyy}`;
}

export default function AdminScheduleScreen() {
  const router = useRouter();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);

  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [selectedCinemaId, setSelectedCinemaId] = useState('ALL');
  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedRoom, setSelectedRoom] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const todayKey = getDayKey(new Date());
  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);

  // Chỉ liệt kê các Tỉnh/Thành phố thực sự có chi nhánh
  const availableCities = useMemo(
    () =>
      [...new Set(cinemas.map((c) => c.city).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
    [cinemas],
  );
  const activeCity =
    selectedCity !== 'ALL' && availableCities.includes(selectedCity) ? selectedCity : 'ALL';

  // Chỉ liệt kê các Phường/Xã thực sự có chi nhánh thuộc khu vực đang chọn
  const availableWards = useMemo(() => {
    const cityCinemas =
      activeCity === 'ALL' ? cinemas : cinemas.filter((c) => c.city === activeCity);
    return [...new Set(cityCinemas.map((c) => c.ward).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi'),
    );
  }, [cinemas, activeCity]);
  const activeWard =
    selectedWard !== 'ALL' && availableWards.includes(selectedWard) ? selectedWard : 'ALL';

  // Chỉ liệt kê các chi nhánh khớp Tỉnh/Thành phố & Phường/Xã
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

  const showtimesPath = useMemo(() => {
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
    return '/admin/showtimes' + (query.length ? '?' + query.join('&') : '');
  }, [activeCity, activeWard, activeCinemaId, activeMovieId]);

  const showtimesQuery = useFetch(showtimesPath, []);
  const allShowtimes = useMemo(
    () =>
      [...(showtimesQuery.data || [])].sort(
        (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
      ),
    [showtimesQuery.data],
  );

  // Chỉ liệt kê tất cả các ngày thực sự đang có lịch chiếu (không giới hạn 1 tuần)
  const availableDates = useMemo(
    () => [...new Set(allShowtimes.map((item) => getDayKey(item.startsAt)))].sort(),
    [allShowtimes],
  );
  const activeDate =
    selectedDate !== 'ALL' && availableDates.includes(selectedDate) ? selectedDate : 'ALL';

  const dateFilteredShowtimes = useMemo(
    () =>
      activeDate === 'ALL'
        ? allShowtimes
        : allShowtimes.filter((item) => getDayKey(item.startsAt) === activeDate),
    [allShowtimes, activeDate],
  );

  const roomOptions = useMemo(() => {
    const rooms = [...new Set(dateFilteredShowtimes.map((item) => item.auditoriumName))].sort(
      (a, b) => a.localeCompare(b, 'vi'),
    );
    return [
      { value: 'ALL', label: 'Tất cả phòng' },
      ...rooms.map((room) => ({ value: room, label: room })),
    ];
  }, [dateFilteredShowtimes]);
  const activeRoom = roomOptions.some((opt) => opt.value === selectedRoom) ? selectedRoom : 'ALL';

  const visibleShowtimes = useMemo(
    () =>
      activeRoom === 'ALL'
        ? dateFilteredShowtimes
        : dateFilteredShowtimes.filter((item) => item.auditoriumName === activeRoom),
    [dateFilteredShowtimes, activeRoom],
  );

  // Gom nhóm theo Ngày -> Phim để xem toàn bộ lịch đang có rõ ràng, dễ quản lý
  const groupedByDate = useMemo(() => {
    const dateMap = new Map();
    for (const st of visibleShowtimes) {
      const dayKey = getDayKey(st.startsAt);
      if (!dateMap.has(dayKey)) {
        dateMap.set(dayKey, new Map());
      }
      const movieMap = dateMap.get(dayKey);
      const existing = movieMap.get(st.movieId) || {
        movieId: st.movieId,
        title: st.title,
        posterPath: st.posterPath,
        items: [],
      };
      existing.items.push(st);
      movieMap.set(st.movieId, existing);
    }

    return [...dateMap.entries()].map(([dayKey, movieMap]) => {
      const moviesInDay = [...movieMap.values()];
      const count = moviesInDay.reduce((sum, m) => sum + m.items.length, 0);
      return { dayKey, count, movies: moviesInDay };
    });
  }, [visibleShowtimes]);

  const dateOptions = useMemo(
    () => [
      { value: 'ALL', label: `Tất cả (${availableDates.length} ngày)` },
      ...availableDates.map((d) => ({
        value: d,
        label: formatDateHeading(d, todayKey),
      })),
    ],
    [availableDates, todayKey],
  );

  const hasFilters =
    activeCity !== 'ALL' ||
    activeWard !== 'ALL' ||
    activeCinemaId !== 'ALL' ||
    activeMovieId !== 'ALL' ||
    activeRoom !== 'ALL' ||
    activeDate !== 'ALL';

  const activeCinemaObj = filteredCinemas.find((c) => c.id === activeCinemaId);
  const scopeLabel = activeCinemaObj
    ? `${activeCinemaObj.name} · ${activeCinemaObj.city}`
    : activeWard !== 'ALL'
      ? `${activeWard}${activeCity !== 'ALL' ? ' · ' + activeCity : ''}`
      : activeCity !== 'ALL'
        ? `Khu vực ${activeCity}`
        : 'Toàn hệ thống Cinema';

  const totalSold = visibleShowtimes.reduce((sum, st) => sum + (st.soldCount || 0), 0);
  const totalSeats = visibleShowtimes.reduce((sum, st) => sum + (st.seatCount || 0), 0);
  const showCinemaOnTile = activeCinemaId === 'ALL';

  function handleCityChange(nextCity) {
    setSelectedCity(nextCity);
    setSelectedWard('ALL');
    setSelectedCinemaId('ALL');
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  function handleWardChange(nextWard) {
    setSelectedWard(nextWard);
    setSelectedCinemaId('ALL');
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  function handleCinemaChange(nextCinemaId) {
    setSelectedCinemaId(nextCinemaId);
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  function handleResetFilters() {
    setSelectedCity('ALL');
    setSelectedWard('ALL');
    setSelectedCinemaId('ALL');
    setSelectedMovieId('ALL');
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  function handleOpenCreate() {
    router.push({
      pathname: '/(admin)/schedule-form',
      params: {
        cinemaId: activeCinemaId === 'ALL' ? filteredCinemas[0]?.id || '' : activeCinemaId,
        date: activeDate === 'ALL' ? todayKey : activeDate,
      },
    });
  }

  function handleEditShowtime(id) {
    router.push({ pathname: '/(admin)/schedule-form', params: { id } });
  }

  return (
    <Screen>
      <Header
        title="Lịch chiếu"
        subtitle={scopeLabel}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {hasFilters && (
              <Pressable onPress={handleResetFilters} style={styles.resetBtn}>
                <AppText
                  style={{ fontSize: 11, color: colors.amber, fontFamily: 'BeVietnamMedium' }}
                >
                  Đặt lại
                </AppText>
              </Pressable>
            )}
            <IconButton outlined name="plus" onPress={handleOpenCreate} />
          </View>
        }
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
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
            onChange={handleCinemaChange}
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

        <View style={styles.filterGrid}>
          <SelectField
            label="Phòng chiếu"
            value={activeRoom}
            options={roomOptions}
            onChange={setSelectedRoom}
            style={styles.filterCol}
          />
          <SelectField
            label="Ngày chiếu"
            value={activeDate}
            options={dateOptions}
            onChange={(nextDate) => {
              setSelectedDate(nextDate);
              setSelectedRoom('ALL');
            }}
            style={styles.filterCol}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', paddingBottom: 12 }}>
          <AppIcon name="calendar" size={14} color={colors.amber} />
          <AppText style={commonStyles.mutedText}>
            {visibleShowtimes.length} suất chiếu
            {totalSeats > 0 ? ` · ${totalSold}/${totalSeats} ghế đã bán` : ''}
          </AppText>
        </View>

        {cinemasQuery.loading || showtimesQuery.loading ? (
          <LoadingView />
        ) : cinemasQuery.error || showtimesQuery.error ? (
          <MessageBox error>{cinemasQuery.error || showtimesQuery.error}</MessageBox>
        ) : visibleShowtimes.length === 0 ? (
          <MessageBox>Chưa có suất chiếu nào cho bộ lọc này.</MessageBox>
        ) : (
          <View style={{ gap: 18 }}>
            {groupedByDate.map((dateSection) => (
              <View key={dateSection.dayKey} style={{ gap: 10 }}>
                <View style={styles.dateSectionHeader}>
                  <AppText
                    style={{ fontFamily: 'BeVietnamSemi', fontSize: 13, color: colors.amber }}
                  >
                    {formatDateHeading(dateSection.dayKey, todayKey)}
                  </AppText>
                  <AppText style={[commonStyles.mutedText, { fontSize: 11 }]}>
                    {dateSection.count} suất
                  </AppText>
                </View>

                {dateSection.movies.map((group) => (
                  <View key={`${dateSection.dayKey}-${group.movieId}`} style={styles.groupCard}>
                    <View style={styles.movieGroupHead}>
                      <MoviePoster
                        movie={group}
                        variant="thumbnail"
                        style={{ width: 38, height: 54, borderRadius: 5 }}
                      />
                      <View style={{ flex: 1 }}>
                        <AppText
                          numberOfLines={2}
                          style={{ fontSize: 13.5, fontFamily: 'BeVietnamSemi' }}
                        >
                          {group.title}
                        </AppText>
                        <AppText style={[commonStyles.mutedText, { marginTop: 3, fontSize: 11 }]}>
                          {group.items.length} suất chiếu · Chạm ô giờ để chỉnh sửa
                        </AppText>
                      </View>
                    </View>

                    <View style={styles.slotGrid}>
                      {group.items.map((st) => {
                        const meta = getStatusMeta(st.status);
                        return (
                          <Pressable
                            key={st.id}
                            onPress={() => handleEditShowtime(st.id)}
                            style={styles.slotTile}
                          >
                            <View style={styles.slotTopRow}>
                              <AppText style={{ fontSize: 13.5, fontFamily: 'BeVietnamBold' }}>
                                {formatTime(st.startsAt)} – {formatTime(st.endsAt)}
                              </AppText>
                              <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
                            </View>
                            {showCinemaOnTile && (
                              <AppText
                                numberOfLines={1}
                                style={{ fontSize: 10.5, color: colors.text, marginTop: 3 }}
                              >
                                {st.cinemaName}
                              </AppText>
                            )}
                            <AppText style={{ fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                              {st.auditoriumName} · {st.format.split(' · ')[0]}
                            </AppText>
                            <AppText style={{ fontSize: 10.5, color: colors.amber, marginTop: 3 }}>
                              {Math.round(st.price / 1000)}k · {st.soldCount}/{st.seatCount} ghế
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        <AppButton
          title="Tạo suất chiếu mới"
          icon="plus"
          style={{ marginTop: 18 }}
          onPress={handleOpenCreate}
        />
      </ScrollView>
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
  dateSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 13,
    gap: 12,
  },
  movieGroupHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotTile: {
    width: '48.4%',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#2d3544',
    backgroundColor: '#161b24',
  },
  slotTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
