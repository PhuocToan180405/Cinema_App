import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { colors, commonStyles } from '../../../src/theme/colors';
import { formatTime, getDayKey, getUpcomingDates } from '../../../src/utils/format';
import { AppText } from '../../../src/components/common/AppText';
import { AppIcon } from '../../../src/components/common/AppIcon';
import { AppButton } from '../../../src/components/common/AppButton';
import {
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../../src/components/common/ScreenLayout';
import { Chip } from '../../../src/components/common/Chip';
import { IconButton } from '../../../src/components/common/IconButton';
import { MoviePoster } from '../../../src/components/movie/MoviePoster';
import { DateStrip } from '../../../src/components/movie/DateStrip';
import { CinemaPickerModal } from '../../../src/components/movie/CinemaPickerModal';

function getStatusMeta(status) {
  if (status === 'ON_SALE') {
    return { label: 'Đang bán', color: colors.success, bg: '#4fd1a518' };
  }
  if (status === 'CANCELLED') {
    return { label: 'Đã hủy', color: colors.danger, bg: '#ff718818' };
  }
  return { label: 'Ngừng bán', color: colors.amber, bg: '#f4b86018' };
}

export default function AdminScheduleScreen() {
  const router = useRouter();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const [selectedCinemaId, setSelectedCinemaId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [groupBy, setGroupBy] = useState('movie'); // 'movie' | 'room'
  const [selectedRoom, setSelectedRoom] = useState('Tất cả');
  const [showCinemaPicker, setShowCinemaPicker] = useState(false);

  const cinemas = cinemasQuery.data || [];
  const activeCinema = cinemas.find((item) => item.id === selectedCinemaId) || cinemas[0] || null;

  const showtimesPath = activeCinema ? '/admin/showtimes?cinemaId=' + activeCinema.id : null;
  const showtimesQuery = useFetch(showtimesPath, []);
  const allShowtimes = showtimesQuery.data || [];

  const activeDate =
    selectedDate || (allShowtimes[0] ? getDayKey(allShowtimes[0].startsAt) : getUpcomingDates()[0]);
  const availableDates = [
    ...new Set([...getUpcomingDates(), ...allShowtimes.map((item) => getDayKey(item.startsAt))]),
  ].sort();

  const dayShowtimes = useMemo(
    () =>
      allShowtimes
        .filter((item) => getDayKey(item.startsAt) === activeDate)
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    [allShowtimes, activeDate],
  );

  const roomOptions = useMemo(
    () => ['Tất cả', ...[...new Set(dayShowtimes.map((item) => item.auditoriumName))].sort()],
    [dayShowtimes],
  );
  const activeRoom = roomOptions.includes(selectedRoom) ? selectedRoom : 'Tất cả';

  const visibleShowtimes = useMemo(
    () =>
      activeRoom === 'Tất cả'
        ? dayShowtimes
        : dayShowtimes.filter((item) => item.auditoriumName === activeRoom),
    [dayShowtimes, activeRoom],
  );

  // Gom nhóm theo từng bộ phim (mỗi phim 1 thẻ, bên dưới là lưới các suất chiếu)
  const groupedByMovie = useMemo(() => {
    const map = new Map();
    for (const st of visibleShowtimes) {
      const existing = map.get(st.movieId) || {
        movieId: st.movieId,
        title: st.title,
        posterPath: st.posterPath,
        items: [],
      };
      existing.items.push(st);
      map.set(st.movieId, existing);
    }
    return [...map.values()];
  }, [visibleShowtimes]);

  // Gom nhóm theo từng phòng chiếu (hiển thị dạng dòng thời gian từ sáng -> tối)
  const groupedByRoom = useMemo(() => {
    const map = new Map();
    for (const st of visibleShowtimes) {
      const existing = map.get(st.auditoriumName) || {
        roomName: st.auditoriumName,
        items: [],
      };
      existing.items.push(st);
      map.set(st.auditoriumName, existing);
    }
    return [...map.values()].sort((a, b) => a.roomName.localeCompare(b.roomName));
  }, [visibleShowtimes]);

  const totalSold = visibleShowtimes.reduce((sum, st) => sum + (st.soldCount || 0), 0);
  const totalSeats = visibleShowtimes.reduce((sum, st) => sum + (st.seatCount || 0), 0);

  function handleOpenCreate() {
    router.push({
      pathname: '/(admin)/schedule-form',
      params: { cinemaId: activeCinema?.id || '', date: activeDate },
    });
  }

  function handleEditShowtime(id) {
    router.push({ pathname: '/(admin)/schedule-form', params: { id } });
  }

  return (
    <Screen>
      <Header
        title="Lịch chiếu"
        subtitle={
          activeCinema ? `${activeCinema.name} · ${activeCinema.city}` : 'Quản lý suất chiếu'
        }
        right={<IconButton outlined name="plus" onPress={handleOpenCreate} />}
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
        <Pressable onPress={() => setShowCinemaPicker(true)} style={styles.cinemaSelector}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <AppIcon name="building" size={15} color={colors.amber} />
            <AppText numberOfLines={1} style={{ fontSize: 12.5, flex: 1 }}>
              {activeCinema ? `${activeCinema.name} (${activeCinema.city})` : 'Chọn rạp'}
            </AppText>
          </View>
          <AppIcon name="down" size={14} color={colors.muted} />
        </Pressable>

        <DateStrip
          dates={availableDates}
          selectedDate={activeDate}
          onSelectDate={(newDate) => {
            setSelectedDate(newDate);
            setSelectedRoom('Tất cả');
          }}
        />

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Chip
            active={groupBy === 'movie'}
            onPress={() => setGroupBy('movie')}
            style={{ flex: 1, alignItems: 'center' }}
          >
            Nhóm theo phim
          </Chip>
          <Chip
            active={groupBy === 'room'}
            onPress={() => setGroupBy('room')}
            style={{ flex: 1, alignItems: 'center' }}
          >
            Lịch theo phòng
          </Chip>
        </View>

        {roomOptions.length > 2 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 7, paddingBottom: 12 }}
          >
            {roomOptions.map((room) => {
              const active = activeRoom === room;
              return (
                <Pressable
                  key={room}
                  onPress={() => setSelectedRoom(room)}
                  style={[styles.roomChip, active && styles.roomChipActive]}
                >
                  <AppText style={[styles.roomChipText, active && styles.roomChipTextActive]}>
                    {room === 'Tất cả' ? 'Tất cả phòng' : room}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center', paddingBottom: 12 }}>
          <AppIcon name="calendar" size={14} color={colors.amber} />
          <AppText style={commonStyles.mutedText}>
            {activeDate.slice(8)}/{activeDate.slice(5, 7)} · {visibleShowtimes.length} suất chiếu
            {totalSeats > 0 ? ` · ${totalSold}/${totalSeats} ghế đã bán` : ''}
          </AppText>
        </View>

        {cinemasQuery.loading || showtimesQuery.loading ? (
          <LoadingView />
        ) : cinemasQuery.error || showtimesQuery.error ? (
          <MessageBox error>{cinemasQuery.error || showtimesQuery.error}</MessageBox>
        ) : visibleShowtimes.length === 0 ? (
          <MessageBox>Chưa có suất chiếu nào cho bộ lọc này.</MessageBox>
        ) : groupBy === 'movie' ? (
          <View style={{ gap: 12 }}>
            {groupedByMovie.map((group) => (
              <View key={group.movieId} style={styles.groupCard}>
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
                          <AppText style={{ fontSize: 14, fontFamily: 'BeVietnamBold' }}>
                            {formatTime(st.startsAt)}
                          </AppText>
                          <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
                        </View>
                        <AppText style={{ fontSize: 10.5, color: colors.muted, marginTop: 3 }}>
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
        ) : (
          <View style={{ gap: 12 }}>
            {groupedByRoom.map((group) => (
              <View key={group.roomName} style={styles.groupCard}>
                <View style={styles.roomGroupHead}>
                  <AppIcon name="building" size={15} color={colors.amber} />
                  <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 14, flex: 1 }}>
                    {group.roomName}
                  </AppText>
                  <AppText style={[commonStyles.mutedText, { fontSize: 11 }]}>
                    {group.items.length} suất
                  </AppText>
                </View>

                <View style={{ gap: 8 }}>
                  {group.items.map((st) => {
                    const meta = getStatusMeta(st.status);
                    return (
                      <Pressable
                        key={st.id}
                        onPress={() => handleEditShowtime(st.id)}
                        style={styles.timelineRow}
                      >
                        <View style={styles.timelineTime}>
                          <AppText style={{ fontSize: 13.5, fontFamily: 'BeVietnamBold' }}>
                            {formatTime(st.startsAt)}
                          </AppText>
                          <AppText style={{ fontSize: 10, color: colors.muted }}>
                            {formatTime(st.endsAt)}
                          </AppText>
                        </View>
                        <View style={{ flex: 1 }}>
                          <AppText
                            numberOfLines={1}
                            style={{ fontSize: 12.5, fontFamily: 'BeVietnamSemi' }}
                          >
                            {st.title}
                          </AppText>
                          <AppText style={{ fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                            {st.format} · {Math.round(st.price / 1000)}k · {st.soldCount}/
                            {st.seatCount} ghế
                          </AppText>
                        </View>
                        <AppText
                          style={{
                            fontSize: 9.5,
                            color: meta.color,
                            backgroundColor: meta.bg,
                            paddingHorizontal: 6,
                            paddingVertical: 3,
                            borderRadius: 5,
                          }}
                        >
                          {meta.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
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

      <CinemaPickerModal
        visible={showCinemaPicker}
        onClose={() => setShowCinemaPicker(false)}
        cinemas={cinemas}
        selectedCinemaId={activeCinema?.id}
        onSelect={(cinemaId) => {
          setSelectedCinemaId(cinemaId);
          setSelectedRoom('Tất cả');
        }}
        topOffset={114}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cinemaSelector: {
    minHeight: 42,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roomChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#28303d',
    backgroundColor: '#121720',
  },
  roomChipActive: {
    borderColor: '#b98944',
    backgroundColor: '#282117',
  },
  roomChipText: {
    fontSize: 11,
    color: colors.muted,
  },
  roomChipTextActive: {
    color: colors.amber,
    fontFamily: 'BeVietnamSemi',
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
    paddingHorizontal: 11,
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
  roomGroupHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#151a23',
    borderWidth: 1,
    borderColor: '#252c39',
  },
  timelineTime: {
    width: 48,
    borderRightWidth: 1,
    borderColor: '#2a3240',
    paddingRight: 8,
  },
});
