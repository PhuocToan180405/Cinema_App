import React from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { AppText } from '../common/AppText';

// Sơ đồ ghế phòng chiếu: đường cong màn hình, lưới ghế thường/đôi có lối đi giữa và chú thích màu
export function SeatGrid({ seats, selectedSeats, onToggleSeat }) {
  const { width } = useWindowDimensions();

  const allRowLabels = seats.map((seat) => seat.row);
  const rowLabels = Array.from(new Set(allRowLabels));
  const standardSeats = seats.filter((seat) => seat.type !== 'COUPLE');
  const hasCoupleSeats = seats.some((seat) => seat.type === 'COUPLE');
  const columnCount = Math.max(1, ...standardSeats.map((seat) => seat.number));
  const middleAisle = Math.floor(columnCount / 2);
  const coupleMiddleAisle = Math.floor(columnCount / 4);
  const seatWidth = Math.max(26, Math.min(29, (width - 96 - (columnCount - 1) * 6) / columnCount));

  // Chọn style nền và viền của ghế theo trạng thái đang chọn, đã bán hoặc đang giữ
  function getSeatStyle(seat, isSelected) {
    if (isSelected) return styles.seatSelected;
    if (seat.status === 'SOLD') return styles.seatSold;
    if (seat.status === 'HELD') return styles.seatHeld;
    if (seat.type === 'COUPLE') return styles.seatCouple;
    return null;
  }

  // Chọn màu chữ hiển thị trên từng ô ghế theo trạng thái hiện tại
  function getSeatTextColor(seat, isSelected) {
    if (isSelected) return '#20180d';
    if (seat.status === 'SOLD') return '#555d6b';
    if (seat.status === 'HELD') return '#8e97a8';
    return '#d9dee7';
  }

  const legendItems = [{ label: 'Còn trống', style: null }];
  if (hasCoupleSeats) {
    legendItems.push({ label: 'Ghế đôi', style: styles.seatCouple });
  }
  legendItems.push(
    { label: 'Đang chọn', style: styles.seatSelected },
    { label: 'Đã bán', style: styles.seatSold },
    { label: 'Đang giữ', style: styles.seatHeld },
  );

  return (
    <>
      <AppText style={styles.screenLabel}>MÀN HÌNH</AppText>
      <View style={{ width: '85%', height: 17, alignSelf: 'center', marginBottom: 22 }}>
        <Svg width="100%" height="17" viewBox="0 0 300 17" preserveAspectRatio="none">
          <Path d="M0 8 Q150 -8 300 8" fill="none" stroke="#d0a66a" strokeWidth="1.5" />
        </Svg>
      </View>

      <ScrollView
        horizontal
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 4 }}
      >
        <View style={{ gap: 9, alignItems: 'center' }}>
          {rowLabels.map((rowLabel) => (
            <View key={rowLabel} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <AppText style={styles.rowLetter}>{rowLabel}</AppText>
              {seats
                .filter((seat) => seat.row === rowLabel)
                .map((seat) => {
                  const isSelected = selectedSeats.some((item) => item.id === seat.id);
                  const isDisabled = seat.status !== 'AVAILABLE';
                  const isCouple = seat.type === 'COUPLE';
                  const currentSeatWidth = isCouple ? seatWidth * 2 + 6 : seatWidth;
                  const hasAisleGap = isCouple
                    ? seat.number === coupleMiddleAisle + 1
                    : seat.number === middleAisle + 1;

                  const seatText = isCouple ? '♥ ' + seat.number : String(seat.number);

                  return (
                    <Pressable
                      key={seat.id}
                      disabled={isDisabled}
                      onPress={() => onToggleSeat(seat)}
                      style={[
                        styles.seat,
                        {
                          width: currentSeatWidth,
                          marginLeft: hasAisleGap ? 10 : 0,
                        },
                        getSeatStyle(seat, isSelected),
                      ]}
                    >
                      <AppText
                        style={{
                          fontSize: 10,
                          color: getSeatTextColor(seat, isSelected),
                        }}
                      >
                        {seatText}
                      </AppText>
                    </Pressable>
                  );
                })}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.legendRow}>
        {legendItems.map((item) => (
          <View key={item.label} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            <View style={[styles.seat, { width: 12, height: 12, borderRadius: 3 }, item.style]} />
            <AppText style={{ fontSize: 10, color: colors.muted }}>{item.label}</AppText>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screenLabel: {
    textAlign: 'center',
    color: '#929aaa',
    fontSize: 9,
    letterSpacing: 3,
    marginTop: 22,
    marginBottom: 8,
  },
  rowLetter: {
    width: 14,
    marginRight: 6,
    fontSize: 10,
    color: '#9aa3b3',
    textAlign: 'center',
  },
  seat: {
    width: 29,
    height: 29,
    borderWidth: 1,
    borderColor: '#4a5364',
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: '#242b37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatCouple: {
    borderColor: '#d96b98',
    backgroundColor: '#2d1c26',
  },
  seatSold: {
    backgroundColor: '#14171d',
    borderColor: '#1d212b',
    opacity: 0.35,
  },
  seatHeld: {
    backgroundColor: '#252630',
    borderColor: '#6d768c',
    borderStyle: 'dashed',
    opacity: 0.65,
  },
  seatSelected: {
    backgroundColor: colors.amber,
    borderColor: colors.amber,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 22,
    marginBottom: 17,
  },
});
