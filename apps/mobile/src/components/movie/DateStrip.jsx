import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { getDayKey, getUpcomingDates } from '../../utils/format';
import { AppText } from '../common/AppText';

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
        const dateObj = new Date(dateKey + 'T12:00:00+07:00');
        const weekday = dateObj.getUTCDay();
        const isToday = dateKey === todayKey;
        const isSelected = dateKey === selectedDate;
        const dayLabel = isToday ? 'Hôm nay' : weekday === 0 ? 'CN' : 'Th ' + (weekday + 1);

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
              {dateObj.getUTCDate()}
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
