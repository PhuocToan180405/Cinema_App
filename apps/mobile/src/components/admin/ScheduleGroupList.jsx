import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { formatTime } from '../../utils/format';
import { AppText } from '../common/AppText';
import { MoviePoster } from '../movie/MoviePoster';

// Trả về nhãn tiếng Việt và màu hiển thị theo trạng thái suất chiếu
function getShowtimeStatusInfo(status) {
  if (status === 'ON_SALE') {
    return { label: 'Đang bán', color: colors.success };
  }
  if (status === 'CANCELLED') {
    return { label: 'Đã hủy', color: colors.danger };
  }
  return { label: 'Ngừng bán', color: colors.amber };
}

// Danh sách lịch chiếu Admin gom nhóm theo Ngày -> Phim -> Ô giờ chiếu
export function ScheduleGroupList({
  groupedByDate,
  todayKey,
  formatDateHeading,
  showCinemaOnTile,
  onEditShowtime,
}) {
  return (
    <View style={{ gap: 18 }}>
      {groupedByDate.map((dateSection) => (
        <View key={dateSection.dayKey} style={{ gap: 10 }}>
          <View style={styles.dateSectionHeader}>
            <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 13, color: colors.amber }}>
              {formatDateHeading(dateSection.dayKey, todayKey)}
            </AppText>
            <AppText style={[commonStyles.mutedText, { fontSize: 11 }]}>
              {dateSection.count} suất
            </AppText>
          </View>

          {dateSection.movies.map((movieGroup) => (
            <View key={`${dateSection.dayKey}-${movieGroup.movieId}`} style={styles.groupCard}>
              <View style={styles.movieGroupHeader}>
                <MoviePoster
                  movie={movieGroup}
                  variant="thumbnail"
                  style={{ width: 38, height: 54, borderRadius: 5 }}
                />
                <View style={{ flex: 1 }}>
                  <AppText
                    numberOfLines={2}
                    style={{ fontSize: 13.5, fontFamily: 'BeVietnamSemi' }}
                  >
                    {movieGroup.title}
                  </AppText>
                  <AppText style={[commonStyles.mutedText, { marginTop: 3, fontSize: 11 }]}>
                    {movieGroup.items.length} suất chiếu · Chạm ô giờ để chỉnh sửa
                  </AppText>
                </View>
              </View>

              <View style={styles.slotGrid}>
                {movieGroup.items.map((showtime) => {
                  const statusInfo = getShowtimeStatusInfo(showtime.status);
                  return (
                    <Pressable
                      key={showtime.id}
                      onPress={() => onEditShowtime(showtime.id)}
                      style={styles.slotTile}
                    >
                      <View style={styles.slotTopRow}>
                        <AppText style={{ fontSize: 13.5, fontFamily: 'BeVietnamBold' }}>
                          {formatTime(showtime.startsAt)} – {formatTime(showtime.endsAt)}
                        </AppText>
                        <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
                      </View>
                      {showCinemaOnTile && (
                        <AppText
                          numberOfLines={1}
                          style={{ fontSize: 10.5, color: colors.text, marginTop: 3 }}
                        >
                          {showtime.cinemaName}
                        </AppText>
                      )}
                      <AppText style={{ fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                        {showtime.auditoriumName} · {showtime.format.split(' · ')[0]}
                      </AppText>
                      <AppText style={{ fontSize: 10.5, color: colors.amber, marginTop: 3 }}>
                        {Math.round(showtime.price / 1000)}k · {showtime.soldCount}/
                        {showtime.seatCount} ghế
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
  );
}

const styles = StyleSheet.create({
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
  movieGroupHeader: {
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
