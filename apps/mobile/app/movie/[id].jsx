import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { formatDate, formatMoney, formatTime, getDayKey } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { Header, LoadingView, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { DockBar } from '../../src/components/common/DockBar';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { DateStrip } from '../../src/components/movie/DateStrip';
import { TrailerModal } from '../../src/components/movie/TrailerModal';

export default function MovieDetailScreen() {
  const { id, showtimeId, date: initialDate } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const movieQuery = useFetch('/movies/' + id);
  const showtimesQuery = useFetch('/showtimes?movieId=' + id, []);
  const cinemasQuery = useFetch('/cinemas', []);

  const [selectedDate, setSelectedDate] = useState(initialDate || null);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(showtimeId || null);
  const [showTrailer, setShowTrailer] = useState(false);

  const movie = movieQuery.data;
  const allShowtimes = showtimesQuery.data || [];
  const cinemas = cinemasQuery.data || [];

  const availableDates = [...new Set(allShowtimes.map((item) => getDayKey(item.startsAt)))].sort();
  const activeDate =
    selectedDate && availableDates.includes(selectedDate)
      ? selectedDate
      : availableDates[0] || null;

  const dayShowtimes = activeDate
    ? allShowtimes.filter((item) => getDayKey(item.startsAt) === activeDate)
    : [];
  const selectedShowtime = selectedShowtimeId
    ? dayShowtimes.find((item) => item.id === selectedShowtimeId)
    : dayShowtimes[0];

  const cinemaIdsForDay = [...new Set(dayShowtimes.map((item) => item.cinemaId))];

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
    <Screen>
      <Header
        title="Chi tiết phim"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {movieQuery.loading ? (
        <LoadingView />
      ) : movieQuery.error ? (
        <View style={{ padding: 20 }}>
          <MessageBox error>{movieQuery.error}</MessageBox>
        </View>
      ) : movie ? (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 22 }}
          >
            <View style={{ height: 230, overflow: 'hidden' }}>
              <MoviePoster movie={movie} variant="detail" style={StyleSheet.absoluteFill} />
              <AppText style={styles.heroTitle}>{movie.title.toLocaleUpperCase('vi')}</AppText>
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

              {showtimesQuery.loading && allShowtimes.length === 0 ? (
                <LoadingView />
              ) : dayShowtimes.length === 0 ? (
                <MessageBox>Phim này hiện chưa có suất chiếu nào đang mở bán.</MessageBox>
              ) : (
                cinemaIdsForDay.map((cinemaId) => {
                  const cinemaShowtimes = dayShowtimes.filter((item) => item.cinemaId === cinemaId);
                  const cinemaInfo = cinemas.find((item) => item.id === cinemaId);

                  return (
                    <View key={cinemaId} style={styles.cinemaBox}>
                      <View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}>
                        <AppIcon name="pin" size={17} color={colors.amber} />
                        <AppText style={{ fontFamily: 'BeVietnamSemi' }}>
                          {cinemaShowtimes[0].cinemaName}
                        </AppText>
                      </View>

                      {cinemaInfo && (
                        <AppText
                          style={[
                            commonStyles.mutedText,
                            { marginTop: 4, marginBottom: 12, marginLeft: 26 },
                          ]}
                        >
                          {cinemaInfo.address}, {cinemaInfo.city}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroTitle: {
    position: 'absolute',
    left: 22,
    bottom: 20,
    right: 22,
    fontFamily: 'BeVietnamHeavy',
    fontSize: 34,
    letterSpacing: 1.5,
    lineHeight: 40,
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
