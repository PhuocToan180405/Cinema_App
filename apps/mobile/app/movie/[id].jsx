import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { formatDate, formatTime, getDayKey } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { DockBar } from '../../src/components/common/DockBar';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { MovieShowtimePicker } from '../../src/components/movie/MovieShowtimePicker';
import { TrailerModal } from '../../src/components/movie/TrailerModal';

// Màn hình Chi tiết phim hiển thị thông tin, trailer và chọn suất chiếu theo rạp/ngày
export default function MovieDetailScreen() {
  const { id, showtimeId, date: initialDate } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const movieQuery = useFetch('/movies/' + id);
  const showtimesQuery = useFetch('/showtimes?movieId=' + id, []);
  const cinemasQuery = useFetch('/cinemas', []);

  const [selectedDate, setSelectedDate] = useState(initialDate || null);
  const [selectedCity, setSelectedCity] = useState('Tất cả');
  const [selectedWard, setSelectedWard] = useState('Tất cả');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(
    showtimeId ? Number(showtimeId) : null,
  );
  const [showTrailer, setShowTrailer] = useState(false);

  const movie = movieQuery.data;
  const allShowtimes = showtimesQuery.data || [];
  const cinemas = cinemasQuery.data || [];
  const cinemaMap = new Map(cinemas.map((cinema) => [cinema.id, cinema]));

  const allDateKeys = allShowtimes.map((item) => getDayKey(item.startsAt));
  const availableDates = Array.from(new Set(allDateKeys)).sort();

  let activeDate = availableDates[0] || null;
  if (selectedDate && availableDates.includes(selectedDate)) {
    activeDate = selectedDate;
  }

  let dayShowtimes = [];
  if (activeDate) {
    dayShowtimes = allShowtimes.filter((item) => getDayKey(item.startsAt) === activeDate);
  }

  const dayCityNames = dayShowtimes
    .map((item) => cinemaMap.get(item.cinemaId)?.city)
    .filter(Boolean);
  const citiesForDay = ['Tất cả', ...Array.from(new Set(dayCityNames))];
  const activeCity = citiesForDay.includes(selectedCity) ? selectedCity : 'Tất cả';

  let wardsForCity = [];
  if (activeCity !== 'Tất cả') {
    const wardNames = [];
    for (const showtimeItem of dayShowtimes) {
      const cinema = cinemaMap.get(showtimeItem.cinemaId);
      if (cinema && cinema.city === activeCity && cinema.ward) {
        wardNames.push(cinema.ward);
      }
    }
    wardsForCity = ['Tất cả', ...Array.from(new Set(wardNames))];
  }
  const activeWard = wardsForCity.includes(selectedWard) ? selectedWard : 'Tất cả';

  const filteredShowtimes = dayShowtimes.filter((item) => {
    const cinema = cinemaMap.get(item.cinemaId);
    if (activeCity !== 'Tất cả' && cinema?.city !== activeCity) return false;
    if (activeWard !== 'Tất cả' && cinema?.ward !== activeWard) return false;
    return true;
  });

  let selectedShowtime = filteredShowtimes[0];
  if (selectedShowtimeId) {
    selectedShowtime = filteredShowtimes.find((item) => item.id === selectedShowtimeId);
  }

  const filteredCinemaIds = filteredShowtimes.map((item) => item.cinemaId);
  const cinemaIdsForDay = Array.from(new Set(filteredCinemaIds));

  // Chuyển sang màn hình chọn ghế cho suất chiếu đã chọn (yêu cầu đăng nhập nếu chưa)
  function handleContinueToSeats() {
    if (!selectedShowtime) return;
    const seatPath = '/seats/' + selectedShowtime.id;
    if (user) {
      router.push(seatPath);
    } else {
      router.push({ pathname: '/login', params: { returnTo: seatPath } });
    }
  }

  return (
    <View style={commonStyles.screen}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={[styles.floatingBack, { top: Math.max(16, insets.top + 8) }]}
      >
        <AppIcon name="back" size={20} />
      </Pressable>

      {movieQuery.loading ? (
        <View style={{ flex: 1, paddingTop: insets.top + 60 }}>
          <LoadingView />
        </View>
      ) : movieQuery.error ? (
        <View style={{ padding: 20, paddingTop: insets.top + 68 }}>
          <MessageBox error>{movieQuery.error}</MessageBox>
        </View>
      ) : movie ? (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 22 }}
          >
            <View style={{ height: 295 + insets.top * 0.4, overflow: 'hidden' }}>
              <MoviePoster movie={movie} variant="detail" style={StyleSheet.absoluteFill} />
              <AppText
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={styles.heroTitle}
              >
                {movie.title.toLocaleUpperCase('vi')}
              </AppText>
            </View>

            <View style={{ paddingHorizontal: 20 }}>
              <View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}>
                <AppText style={styles.ageTag}>{movie.ageRating}</AppText>
                <AppText style={commonStyles.mutedText}>{movie.durationMinutes} phút</AppText>
                <AppText style={commonStyles.mutedText}>·</AppText>
                <AppText style={commonStyles.mutedText}>{selectedShowtime?.format || '2D'}</AppText>
                <Pressable
                  onPress={() => setShowTrailer(true)}
                  style={{ marginLeft: 'auto', padding: 6 }}
                >
                  <AppIcon name="play" color={colors.amber} />
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
                <AppText style={styles.tagChip}>{movie.genre}</AppText>
                <AppText style={styles.tagChip}>
                  {movie.status === 'SHOWING' ? 'Đang chiếu' : 'Sắp chiếu'}
                </AppText>
              </View>

              <AppText style={{ color: '#b1b8c6', lineHeight: 23, marginTop: 14 }}>
                {movie.description}
              </AppText>

              {(Boolean(movie.director) || Boolean(movie.cast)) && (
                <View style={styles.creditsBox}>
                  {Boolean(movie.director) && (
                    <View style={styles.creditRow}>
                      <AppText style={styles.creditLabel}>Đạo diễn</AppText>
                      <AppText style={styles.creditValue}>{movie.director}</AppText>
                    </View>
                  )}
                  {Boolean(movie.cast) && (
                    <View style={styles.creditRow}>
                      <AppText style={styles.creditLabel}>Diễn viên</AppText>
                      <AppText style={styles.creditValue}>{movie.cast}</AppText>
                    </View>
                  )}
                </View>
              )}

              <View style={commonStyles.divider} />

              <MovieShowtimePicker
                loading={showtimesQuery.loading}
                allShowtimesCount={allShowtimes.length}
                availableDates={availableDates}
                activeDate={activeDate}
                onSelectDate={(newDate) => {
                  setSelectedDate(newDate);
                  setSelectedShowtimeId(null);
                }}
                citiesForDay={citiesForDay}
                activeCity={activeCity}
                onSelectCity={(city) => {
                  setSelectedCity(city);
                  setSelectedWard('Tất cả');
                  setSelectedShowtimeId(null);
                }}
                wardsForCity={wardsForCity}
                activeWard={activeWard}
                onSelectWard={(ward) => {
                  setSelectedWard(ward);
                  setSelectedShowtimeId(null);
                }}
                filteredShowtimes={filteredShowtimes}
                cinemaIdsForDay={cinemaIdsForDay}
                cinemaMap={cinemaMap}
                selectedShowtime={selectedShowtime}
                onSelectShowtime={setSelectedShowtimeId}
              />
            </View>
          </ScrollView>

          <DockBar
            label={
              selectedShowtime
                ? `${selectedShowtime.cinemaName} · ${formatDate(selectedShowtime.startsAt)}`
                : 'Chọn một suất chiếu'
            }
            buttonTitle="Chọn ghế"
            disabled={!selectedShowtime}
            onPress={handleContinueToSeats}
          >
            <AppText style={{ fontSize: 17, fontFamily: 'BeVietnamSemi' }}>
              {selectedShowtime ? formatTime(selectedShowtime.startsAt) : '—'}
            </AppText>
          </DockBar>

          <TrailerModal movie={movie} visible={showTrailer} onClose={() => setShowTrailer(false)} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingBack: {
    position: 'absolute',
    left: 16,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0b0d12a8',
    borderWidth: 1,
    borderColor: '#ffffff24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    position: 'absolute',
    left: 20,
    bottom: 18,
    right: 20,
    fontFamily: 'BeVietnamBold',
    fontSize: 23,
    letterSpacing: 0.5,
    lineHeight: 30,
  },
  ageTag: {
    borderWidth: 1,
    borderColor: '#70522f',
    borderRadius: 3,
    fontSize: 10,
    color: colors.amber,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  tagChip: {
    fontSize: 10,
    color: colors.muted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  creditsBox: {
    marginTop: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: '#11151c',
    gap: 8,
  },
  creditRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  creditLabel: {
    width: 74,
    fontSize: 12,
    color: colors.muted,
  },
  creditValue: {
    flex: 1,
    fontSize: 12,
    color: colors.text,
    lineHeight: 19,
  },
});
