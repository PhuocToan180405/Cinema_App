import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { colors, commonStyles } from '../../../src/theme/colors';
import { formatMoney, formatTime, getDayKey, getUpcomingDates } from '../../../src/utils/format';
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
import { DateStrip } from '../../../src/components/movie/DateStrip';
import { CinemaPickerModal } from '../../../src/components/movie/CinemaPickerModal';

export default function AdminScheduleScreen() {
  const router = useRouter();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const [selectedCinemaId, setSelectedCinemaId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showCinemaPicker, setShowCinemaPicker] = useState(false);

  const cinemas = cinemasQuery.data || [];
  const activeCinema =
    cinemas.find((item) => item.id === selectedCinemaId) || cinemas[0] || null;

  const showtimesPath = activeCinema ? '/admin/showtimes?cinemaId=' + activeCinema.id : null;
  const showtimesQuery = useFetch(showtimesPath, []);
  const allShowtimes = showtimesQuery.data || [];

  const activeDate =
    selectedDate || (allShowtimes[0] ? getDayKey(allShowtimes[0].startsAt) : getUpcomingDates()[0]);
  const availableDates = [
    ...new Set([...getUpcomingDates(), ...allShowtimes.map((item) => getDayKey(item.startsAt))]),
  ].sort();

  const dayShowtimes = allShowtimes.filter((item) => getDayKey(item.startsAt) === activeDate);

  function handleOpenCreate() {
    router.push({
      pathname: '/(admin)/schedule-form',
      params: { cinemaId: activeCinema?.id || '', date: activeDate },
    });
  }

  return (
    <Screen>
      <Header
        title="Lịch chiếu"
        subtitle={activeCinema?.name}
        right={<IconButton outlined name="plus" onPress={handleOpenCreate} />}
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
        <Pressable
          onPress={() => setShowCinemaPicker(true)}
          style={{
            minHeight: 40,
            paddingVertical: 9,
            paddingHorizontal: 13,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 8,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <AppText style={{ fontSize: 12, color: colors.muted }}>
            {activeCinema?.name || 'Chọn rạp'}
          </AppText>
          <AppIcon name="down" size={14} color={colors.muted} />
        </Pressable>

        <DateStrip
          dates={availableDates}
          selectedDate={activeDate}
          onSelectDate={setSelectedDate}
        />

        <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', paddingBottom: 12 }}>
          <AppIcon name="calendar" size={15} color={colors.amber} />
          <AppText style={commonStyles.mutedText}>
            Ngày {Number(activeDate.slice(8))} tháng {Number(activeDate.slice(5, 7))} ·{' '}
            {dayShowtimes.length} suất chiếu
          </AppText>
        </View>

        {cinemasQuery.loading || showtimesQuery.loading ? (
          <LoadingView />
        ) : cinemasQuery.error || showtimesQuery.error ? (
          <MessageBox error>{cinemasQuery.error || showtimesQuery.error}</MessageBox>
        ) : (
          <View style={{ gap: 13 }}>
            {dayShowtimes.length === 0 && (
              <MessageBox>Chưa có suất chiếu nào cho ngày này.</MessageBox>
            )}

            {dayShowtimes.map((showtime) => {
              const statusLabel =
                showtime.status === 'ON_SALE'
                  ? 'Đang bán'
                  : showtime.status === 'CANCELLED'
                    ? 'Đã hủy'
                    : 'Ngừng bán';

              return (
                <View
                  key={showtime.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 11,
                    padding: 14,
                  }}
                >
                  <View style={{ flexDirection: 'row', gap: 11, alignItems: 'center' }}>
                    <MoviePoster
                      movie={showtime}
                      variant="admin"
                      style={{ width: 43, height: 61, borderRadius: 5 }}
                    />
                    <View style={{ flex: 1 }}>
                      <AppText style={{ fontSize: 13, fontFamily: 'BeVietnamSemi' }}>
                        {showtime.title}
                      </AppText>
                      <AppText style={[commonStyles.mutedText, { marginTop: 4 }]}>
                        {showtime.auditoriumName} · {showtime.format}
                        {'\n'}
                        {formatMoney(showtime.price)} / vé
                      </AppText>
                    </View>
                    <AppText
                      style={{
                        fontSize: 10,
                        color: showtime.status === 'ON_SALE' ? colors.success : colors.amber,
                        backgroundColor:
                          showtime.status === 'ON_SALE' ? '#4fd1a513' : '#f4b86015',
                        paddingVertical: 4,
                        paddingHorizontal: 7,
                        borderRadius: 5,
                      }}
                    >
                      {statusLabel}
                    </AppText>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTopWidth: 1,
                      borderColor: colors.border,
                      paddingTop: 11,
                      marginTop: 12,
                    }}
                  >
                    <AppText style={{ fontSize: 17, fontFamily: 'BeVietnamSemi' }}>
                      {formatTime(showtime.startsAt)}{' '}
                      <AppText style={{ fontSize: 10, color: colors.muted }}>
                        · {showtime.soldCount}/{showtime.seatCount} ghế
                      </AppText>
                    </AppText>
                    <AppButton
                      secondary
                      title="Chỉnh sửa"
                      style={{ minHeight: 36, paddingVertical: 6, paddingHorizontal: 12 }}
                      onPress={() =>
                        router.push({
                          pathname: '/(admin)/schedule-form',
                          params: { id: showtime.id },
                        })
                      }
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <AppButton
          title="Tạo suất chiếu mới"
          icon="plus"
          style={{ marginTop: 18 }}
          onPress={handleOpenCreate}
        />
      </ScrollView>

      <CinemaPickerModal
        visible={showCinemaPicker}
        onClose={() => setShowCinemaPicker(false)}
        cinemas={cinemas}
        selectedCinemaId={activeCinema?.id}
        onSelect={setSelectedCinemaId}
        topOffset={114}
      />
    </Screen>
  );
}
