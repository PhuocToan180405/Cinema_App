import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { formatDate, formatMoney, formatTime, getDayKey } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { DockBar } from '../../src/components/common/DockBar';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { DateStrip } from '../../src/components/movie/DateStrip';
import { TrailerModal } from '../../src/components/movie/TrailerModal';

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
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(showtimeId || null);
  const [showTrailer, setShowTrailer] = useState(false);

  const movie = movieQuery.data;
  const allShowtimes = showtimesQuery.data || [];
  const cinemas = cinemasQuery.data || [];
  const cinemaMap = new Map(cinemas.map((c) => [c.id, c]));

  const availableDates = [...new Set(allShowtimes.map((item) => getDayKey(item.startsAt)))].sort();
  const activeDate =
    selectedDate && availableDates.includes(selectedDate)
      ? selectedDate
      : availableDates[0] || null;

  const dayShowtimes = activeDate
    ? allShowtimes.filter((item) => getDayKey(item.startsAt) === activeDate)
    : [];

  const citiesForDay = [
    'Tất cả',
    ...new Set(dayShowtimes.map((item) => cinemaMap.get(item.cinemaId)?.city).filter(Boolean)),
  ];
  const activeCity = citiesForDay.includes(selectedCity) ? selectedCity : 'Tất cả';

  const wardsForCity =
    activeCity === 'Tất cả'
      ? []
      : [
          'Tất cả',
          ...new Set(
            dayShowtimes
              .map((item) => cinemaMap.get(item.cinemaId))
              .filter((c) => c && c.city === activeCity && c.ward)
              .map((c) => c.ward),
          ),
        ];
  const activeWard = wardsForCity.includes(selectedWard) ? selectedWard : 'Tất cả';

  const filteredShowtimes = dayShowtimes.filter((item) => {
    const c = cinemaMap.get(item.cinemaId);
    if (activeCity !== 'Tất cả' && c?.city !== activeCity) return false;
    if (activeWard !== 'Tất cả' && c?.ward !== activeWard) return false;
    return true;
  });

  const selectedShowtime = selectedShowtimeId
    ? filteredShowtimes.find((item) => item.id === selectedShowtimeId)
    : filteredShowtimes[0];

  const cinemaIdsForDay = [...new Set(filteredShowtimes.map((item) => item.cinemaId))];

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

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <AppText style={{ fontSize: 15, fontFamily: 'BeVietnamSemi' }}>
                  Chọn suất chiếu
                </AppText>
                {activeDate && (
                  <AppText style={commonStyles.mutedText}>
                    Tháng {Number(activeDate.slice(5, 7))}, {activeDate.slice(0, 4)}
                  </AppText>
                )}
              </View>

              {availableDates.length > 0 && (
                <DateStrip
                  dates={availableDates}
                  selectedDate={activeDate}
                  onSelectDate={(newDate) => {
                    setSelectedDate(newDate);
                    setSelectedShowtimeId(null);
                  }}
                />
              )}

              {citiesForDay.length > 2 && (
                <View style={{ gap: 8, marginBottom: 14 }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 7 }}
                  >
                    {citiesForDay.map((city) => {
                      const isActive = activeCity === city;
                      return (
                        <Pressable
                          key={city}
                          onPress={() => {
                            setSelectedCity(city);
                            setSelectedWard('Tất cả');
                            setSelectedShowtimeId(null);
                          }}
                          style={[styles.filterChip, isActive && styles.filterChipActive]}
                        >
                          <AppText
                            style={[styles.filterChipText, isActive && styles.filterChipTextActive]}
                          >
                            {city}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  {wardsForCity.length > 2 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6 }}
                    >
                      {wardsForCity.map((ward) => {
                        const isActive = activeWard === ward;
                        return (
                          <Pressable
                            key={ward}
                            onPress={() => {
                              setSelectedWard(ward);
                              setSelectedShowtimeId(null);
                            }}
                            style={[styles.wardChip, isActive && styles.wardChipActive]}
                          >
                            <AppText
                              style={[styles.wardChipText, isActive && styles.wardChipTextActive]}
                            >
                              {ward === 'Tất cả' ? 'Tất cả phường' : ward}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              )}

              {showtimesQuery.loading && allShowtimes.length === 0 ? (
                <LoadingView />
              ) : filteredShowtimes.length === 0 ? (
                <MessageBox>Phim này hiện chưa có suất chiếu nào đang mở bán.</MessageBox>
              ) : (
                cinemaIdsForDay.map((cinemaId) => {
                  const cinemaShowtimes = filteredShowtimes.filter(
                    (item) => item.cinemaId === cinemaId,
                  );
                  const cinemaInfo = cinemaMap.get(cinemaId);
                  const fullAddress = cinemaInfo
                    ? [cinemaInfo.address, cinemaInfo.ward, cinemaInfo.city]
                        .filter(Boolean)
                        .join(', ')
                    : '';

                  return (
                    <View key={cinemaId} style={styles.cinemaBox}>
                      <View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}>
                        <AppIcon name="pin" size={17} color={colors.amber} />
                        <AppText style={{ fontFamily: 'BeVietnamSemi', flex: 1 }}>
                          {cinemaShowtimes[0].cinemaName}
                        </AppText>
                        {Boolean(cinemaInfo?.city) && (
                          <AppText style={styles.cinemaCityTag}>{cinemaInfo.city}</AppText>
                        )}
                      </View>

                      {Boolean(fullAddress) && (
                        <AppText
                          style={[
                            commonStyles.mutedText,
                            { marginTop: 4, marginBottom: 12, marginLeft: 26 },
                          ]}
                        >
                          {fullAddress}
                        </AppText>
                      )}

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {cinemaShowtimes.map((showtime) => {
                          const isSelected = selectedShowtime?.id === showtime.id;
                          return (
                            <Pressable
                              key={showtime.id}
                              onPress={() => setSelectedShowtimeId(showtime.id)}
                              style={[
                                styles.timeButton,
                                isSelected && {
                                  borderColor: colors.amber,
                                  backgroundColor: '#35291b',
                                },
                              ]}
                            >
                              <AppText
                                style={{
                                  fontSize: 14,
                                  color: isSelected ? colors.amber : colors.text,
                                }}
                              >
                                {formatTime(showtime.startsAt)}
                              </AppText>
                              <AppText style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>
                                {formatMoney(showtime.price)}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })
              )}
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
  cinemaBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    backgroundColor: '#11151c',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#2f3745',
    backgroundColor: '#151a23',
  },
  filterChipActive: {
    borderColor: colors.amber,
    backgroundColor: '#35291b',
  },
  filterChipText: {
    fontSize: 11.5,
    color: colors.muted,
  },
  filterChipTextActive: {
    color: colors.amber,
    fontFamily: 'BeVietnamSemi',
  },
  wardChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#28303d',
    backgroundColor: '#121720',
  },
  wardChipActive: {
    borderColor: '#b98944',
    backgroundColor: '#282117',
  },
  wardChipText: {
    fontSize: 10.5,
    color: colors.muted,
  },
  wardChipTextActive: {
    color: colors.amber,
  },
  cinemaCityTag: {
    fontSize: 10,
    color: colors.muted,
    backgroundColor: '#1b2230',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  timeButton: {
    width: '30.8%',
    minHeight: 54,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#343b47',
    borderRadius: 7,
    backgroundColor: '#181d26',
    alignItems: 'center',
  },
});
