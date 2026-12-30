import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { formatMoney, formatTime } from '../../utils/format';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { LoadingView, MessageBox } from '../common/ScreenLayout';
import { DateStrip } from './DateStrip';

// Khu vực chọn ngày, lọc theo Tỉnh/Phường và chọn khung giờ chiếu của từng chi nhánh rạp
export function MovieShowtimePicker({
  loading,
  allShowtimesCount,
  availableDates,
  activeDate,
  onSelectDate,
  citiesForDay,
  activeCity,
  onSelectCity,
  wardsForCity,
  activeWard,
  onSelectWard,
  filteredShowtimes,
  cinemaIdsForDay,
  cinemaMap,
  selectedShowtime,
  onSelectShowtime,
}) {
  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText style={{ fontSize: 15, fontFamily: 'BeVietnamSemi' }}>Chọn suất chiếu</AppText>
        {activeDate && (
          <AppText style={commonStyles.mutedText}>
            Tháng {Number(activeDate.slice(5, 7))}, {activeDate.slice(0, 4)}
          </AppText>
        )}
      </View>

      {availableDates.length > 0 && (
        <DateStrip dates={availableDates} selectedDate={activeDate} onSelectDate={onSelectDate} />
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
                  onPress={() => onSelectCity(city)}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                >
                  <AppText style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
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
                    onPress={() => onSelectWard(ward)}
                    style={[styles.wardChip, isActive && styles.wardChipActive]}
                  >
                    <AppText style={[styles.wardChipText, isActive && styles.wardChipTextActive]}>
                      {ward === 'Tất cả' ? 'Tất cả phường' : ward}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {loading && allShowtimesCount === 0 ? (
        <LoadingView />
      ) : filteredShowtimes.length === 0 ? (
        <MessageBox>Phim này hiện chưa có suất chiếu nào đang mở bán.</MessageBox>
      ) : (
        cinemaIdsForDay.map((cinemaId) => {
          const cinemaShowtimes = filteredShowtimes.filter((item) => item.cinemaId === cinemaId);
          const cinemaInfo = cinemaMap.get(cinemaId);
          const fullAddress = cinemaInfo
            ? [cinemaInfo.address, cinemaInfo.ward, cinemaInfo.city].filter(Boolean).join(', ')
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
                      onPress={() => onSelectShowtime(showtime.id)}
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
    </>
  );
}

const styles = StyleSheet.create({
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
