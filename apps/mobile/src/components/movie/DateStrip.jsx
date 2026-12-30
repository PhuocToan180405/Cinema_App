import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { getDayKey, getUpcomingDates } from '../../utils/format';
import { AppText } from '../common/AppText';

// Thanh cuộn ngang cho phép khách chọn ngày xem phim
export function DateStrip({ dates = getUpcomingDates(), selectedDate, onSelectDate }) {
  const todayKey = getDayKey(new Date());

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, marginTop: 13, marginBottom: 18 }}
      contentContainerStyle={{ gap: 8, paddingBottom: 3 }}
    >
      {dates.map((dateKey) => {
        const dateObject = new Date(dateKey + 'T12:00:00+07:00');
        const weekday = dateObject.getUTCDay();
        const isToday = dateKey === todayKey;
        const isSelected = dateKey === selectedDate;

        let dayLabel = 'Th ' + (weekday + 1);
        if (isToday) {
          dayLabel = 'Hôm nay';
        } else if (weekday === 0) {
          dayLabel = 'CN';
        }

        return (
          <Pressable
            key={dateKey}
            onPress={() => onSelectDate(dateKey)}
            style={[
              styles.dateBox,
              isToday && { minWidth: 60 },
              isSelected && { backgroundColor: colors.amber, borderColor: colors.amber },
            ]}
          >
            <AppText style={{ fontSize: 11, color: isSelected ? '#352519' : colors.muted }}>
              {dayLabel}
            </AppText>
            <AppText
              style={{
                fontSize: 19,
                fontFamily: 'BeVietnamSemi',
                color: isSelected ? '#211a13' : colors.text,
              }}
            >
              {dateObject.getUTCDate()}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  dateBox: {
    minWidth: 48,
    minHeight: 68,
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 10,
  },
});
