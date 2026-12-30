import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { useCinemaFilter } from '../../../src/hooks/useCinemaFilter';
import { colors, commonStyles } from '../../../src/theme/colors';
import { getDayKey } from '../../../src/utils/format';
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
import { SelectField } from '../../../src/components/admin/SelectField';
import { ScheduleGroupList } from '../../../src/components/admin/ScheduleGroupList';

// Định dạng tiêu đề ngày (VD: Hôm nay · Thứ 4, 30/12) cho nhóm lịch chiếu
function formatDateHeading(dateKey, todayKey) {
  const dateObject = new Date(dateKey + 'T12:00:00+07:00');
  const weekday = dateObject.getUTCDay();

  let dayLabel = `Thứ ${weekday + 1}`;
  if (dateKey === todayKey) {
    dayLabel = 'Hôm nay';
  } else if (weekday === 0) {
    dayLabel = 'Chủ nhật';
  }

  const day = dateKey.slice(8, 10);
  const month = dateKey.slice(5, 7);
  const year = dateKey.slice(0, 4);
  return `${dayLabel} · ${day}/${month}/${year}`;
}

// Màn hình quản lý lịch chiếu toàn hệ thống kèm bộ lọc 6 chiều
export default function AdminScheduleScreen() {
  const router = useRouter();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);

  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);
  const locationFilter = useCinemaFilter(cinemas, { allowAll: true });

  const [selectedMovieId, setSelectedMovieId] = useState('ALL');
  const [selectedRoom, setSelectedRoom] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('ALL');

  const todayKey = getDayKey(new Date());

  const activeMovieId =
    selectedMovieId !== 'ALL' && movies.some((movie) => movie.id === selectedMovieId)
      ? selectedMovieId
      : 'ALL';

  const showtimesPath = useMemo(() => {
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
    return '/admin/showtimes' + (queryParts.length ? '?' + queryParts.join('&') : '');
  }, [
    locationFilter.activeCity,
    locationFilter.activeWard,
    locationFilter.activeCinemaId,
    activeMovieId,
  ]);

  const showtimesQuery = useFetch(showtimesPath, []);
  const allShowtimes = useMemo(
    () =>
      [...(showtimesQuery.data || [])].sort(
        (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
      ),
    [showtimesQuery.data],
  );

  // Liệt kê tất cả các ngày thực sự đang có lịch chiếu
  const availableDates = useMemo(() => {
    const allDateKeys = allShowtimes.map((showtime) => getDayKey(showtime.startsAt));
    return Array.from(new Set(allDateKeys)).sort();
  }, [allShowtimes]);
  const activeDate =
    selectedDate !== 'ALL' && availableDates.includes(selectedDate) ? selectedDate : 'ALL';

  const dateFilteredShowtimes = useMemo(() => {
    if (activeDate === 'ALL') return allShowtimes;
    return allShowtimes.filter((showtime) => getDayKey(showtime.startsAt) === activeDate);
  }, [allShowtimes, activeDate]);

  const roomOptions = useMemo(() => {
    const allRoomNames = dateFilteredShowtimes.map((showtime) => showtime.auditoriumName);
    const roomNames = Array.from(new Set(allRoomNames)).sort((first, second) =>
      first.localeCompare(second, 'vi'),
    );
    return [
      { value: 'ALL', label: 'Tất cả phòng' },
      ...roomNames.map((roomName) => ({ value: roomName, label: roomName })),
    ];
  }, [dateFilteredShowtimes]);

  const activeRoom = roomOptions.some((option) => option.value === selectedRoom)
    ? selectedRoom
    : 'ALL';

  const visibleShowtimes = useMemo(
    () =>
      activeRoom === 'ALL'
        ? dateFilteredShowtimes
        : dateFilteredShowtimes.filter((showtime) => showtime.auditoriumName === activeRoom),
    [dateFilteredShowtimes, activeRoom],
  );

  // Gom nhóm theo Ngày -> Phim để xem toàn bộ lịch chiếu rõ ràng
  const groupedByDate = useMemo(() => {
    const dateMap = new Map();
    for (const showtime of visibleShowtimes) {
      const dayKey = getDayKey(showtime.startsAt);
      if (!dateMap.has(dayKey)) {
        dateMap.set(dayKey, new Map());
      }
      const movieMap = dateMap.get(dayKey);
      const existingGroup = movieMap.get(showtime.movieId) || {
        movieId: showtime.movieId,
        title: showtime.title,
        posterPath: showtime.posterPath,
        items: [],
      };
      existingGroup.items.push(showtime);
      movieMap.set(showtime.movieId, existingGroup);
    }

    return [...dateMap.entries()].map(([dayKey, movieMap]) => {
      const moviesInDay = [...movieMap.values()];
      const count = moviesInDay.reduce((sum, movieGroup) => sum + movieGroup.items.length, 0);
      return { dayKey, count, movies: moviesInDay };
    });
  }, [visibleShowtimes]);

  const dateOptions = useMemo(
    () => [
      { value: 'ALL', label: `Tất cả (${availableDates.length} ngày)` },
      ...availableDates.map((dateKey) => ({
        value: dateKey,
        label: formatDateHeading(dateKey, todayKey),
      })),
    ],
    [availableDates, todayKey],
  );

  const hasFilters =
    locationFilter.hasLocationFilter ||
    activeMovieId !== 'ALL' ||
    activeRoom !== 'ALL' ||
    activeDate !== 'ALL';

  let scopeLabel = 'Toàn hệ thống Cinema';
  if (locationFilter.activeCinema) {
    scopeLabel = `${locationFilter.activeCinema.name} · ${locationFilter.activeCinema.city}`;
  } else if (locationFilter.activeWard !== 'ALL') {
    scopeLabel = locationFilter.activeWard;
    if (locationFilter.activeCity !== 'ALL') {
      scopeLabel += ' · ' + locationFilter.activeCity;
    }
  } else if (locationFilter.activeCity !== 'ALL') {
    scopeLabel = `Khu vực ${locationFilter.activeCity}`;
  }

  const totalSoldSeats = visibleShowtimes.reduce(
    (sum, showtime) => sum + (showtime.soldCount || 0),
    0,
  );
  const totalSeatCapacity = visibleShowtimes.reduce(
    (sum, showtime) => sum + (showtime.seatCount || 0),
    0,
  );

  // Đổi tỉnh/thành lọc và đặt lại phòng chiếu, ngày chiếu
  function handleCityChange(nextCity) {
    locationFilter.handleCityChange(nextCity);
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  // Đổi phường/xã lọc và đặt lại phòng chiếu, ngày chiếu
  function handleWardChange(nextWard) {
    locationFilter.handleWardChange(nextWard);
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  // Đổi chi nhánh rạp lọc và đặt lại phòng chiếu, ngày chiếu
  function handleCinemaChange(nextCinemaId) {
    locationFilter.handleCinemaChange(nextCinemaId);
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  // Xóa toàn bộ bộ lọc lịch chiếu về mặc định
  function handleResetFilters() {
    locationFilter.resetLocation();
    setSelectedMovieId('ALL');
    setSelectedRoom('ALL');
    setSelectedDate('ALL');
  }

  // Mở form tạo suất chiếu mới và truyền sẵn bộ lọc hiện tại
  function handleOpenCreate() {
    router.push({
      pathname: '/(admin)/schedule-form',
      params: {
        cinemaId:
          locationFilter.activeCinemaId === 'ALL'
            ? locationFilter.filteredCinemas[0]?.id || ''
            : locationFilter.activeCinemaId,
        date: activeDate === 'ALL' ? todayKey : activeDate,
      },
    });
  }

  // Mở form chỉnh sửa suất chiếu theo ID
  function handleEditShowtime(showtimeId) {
    router.push({ pathname: '/(admin)/schedule-form', params: { id: showtimeId } });
  }

  return (
    <Screen>
      <Header
        title="Lịch chiếu"
        subtitle={scopeLabel}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {hasFilters && (
              <Pressable onPress={handleResetFilters} style={styles.resetButton}>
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
            value={locationFilter.activeCity}
            options={locationFilter.cityOptions}
            onChange={handleCityChange}
            style={styles.filterColumn}
          />
          <SelectField
            label="Phường / Xã"
            value={locationFilter.activeWard}
            options={locationFilter.wardOptions}
            onChange={handleWardChange}
            style={styles.filterColumn}
          />
        </View>

        <View style={styles.filterGrid}>
          <SelectField
            label="Chi nhánh"
            value={locationFilter.activeCinemaId}
            options={locationFilter.cinemaOptions}
            onChange={handleCinemaChange}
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

        <View style={styles.filterGrid}>
          <SelectField
            label="Phòng chiếu"
            value={activeRoom}
            options={roomOptions}
            onChange={setSelectedRoom}
            style={styles.filterColumn}
          />
          <SelectField
            label="Ngày chiếu"
            value={activeDate}
            options={dateOptions}
            onChange={(nextDate) => {
              setSelectedDate(nextDate);
              setSelectedRoom('ALL');
            }}
            style={styles.filterColumn}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', paddingBottom: 12 }}>
          <AppIcon name="calendar" size={14} color={colors.amber} />
          <AppText style={commonStyles.mutedText}>
            {visibleShowtimes.length} suất chiếu
            {totalSeatCapacity > 0 ? ` · ${totalSoldSeats}/${totalSeatCapacity} ghế đã bán` : ''}
          </AppText>
        </View>

        {cinemasQuery.loading || showtimesQuery.loading ? (
          <LoadingView />
        ) : cinemasQuery.error || showtimesQuery.error ? (
          <MessageBox error>{cinemasQuery.error || showtimesQuery.error}</MessageBox>
        ) : visibleShowtimes.length === 0 ? (
          <MessageBox>Chưa có suất chiếu nào cho bộ lọc này.</MessageBox>
        ) : (
          <ScheduleGroupList
            groupedByDate={groupedByDate}
            todayKey={todayKey}
            formatDateHeading={formatDateHeading}
            showCinemaOnTile={locationFilter.activeCinemaId === 'ALL'}
            onEditShowtime={handleEditShowtime}
          />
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
});
