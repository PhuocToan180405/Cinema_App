import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { useSeatMap } from '../../src/hooks/useSeatMap';
import { colors } from '../../src/theme/colors';
import { formatDate, formatMoney, formatTime } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { Header, LoadingView, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { DockBar } from '../../src/components/common/DockBar';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { SeatGrid } from '../../src/components/booking/SeatGrid';

export default function SeatSelectionScreen() {
  const { id: showtimeId } = useLocalSearchParams();
  const router = useRouter();
  const { user, api } = useAuth();

  const { data, loading, error, reload } = useSeatMap(showtimeId);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [notice, setNotice] = useState('');
  const [existingOrderId, setExistingOrderId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedSeatIds([]);
  }, [showtimeId]);

  if (!user) {
    return <Redirect href={{ pathname: '/login', params: { returnTo: '/seats/' + showtimeId } }} />;
  }

  if (!hasRole(user, 'CUSTOMER')) {
    return (
      <Screen>
        <Header title="Đặt vé" onBack={() => router.back()} />
        <View style={{ padding: 20 }}>
          <MessageBox>Tài khoản này không có vai trò Khách hàng để đặt vé.</MessageBox>
        </View>
      </Screen>
    );
  }

  const seats = data?.seats || [];
  const showtime = data?.showtime || null;

  // Chỉ giữ những ghế vẫn đang còn trống trong danh sách đang chọn
  const selectedSeats = seats.filter(
    (seat) => selectedSeatIds.includes(seat.id) && seat.status === 'AVAILABLE',
  );
  const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const myHeldOrderId = seats.find((seat) => seat.status === 'HELD' && seat.myOrderId)?.myOrderId;

  function toggleSeat(seat) {
    const isSelected = selectedSeats.some((item) => item.id === seat.id);
    if (isSelected) {
      setSelectedSeatIds(selectedSeats.filter((item) => item.id !== seat.id).map((item) => item.id));
      return;
    }

    if (selectedSeats.length >= 8) {
      setNotice('Bạn chỉ có thể chọn tối đa 8 ghế cho mỗi đơn.');
      return;
    }

    setSelectedSeatIds([...selectedSeats.map((item) => item.id), seat.id]);
  }

  // Gợi ý nhanh 2 ghế gần giữa phòng
  function handleQuickPickPair() {
    const rowLabels = [...new Set(seats.map((seat) => seat.row))];
    const standardSeats = seats.filter((seat) => seat.type !== 'COUPLE');
    const columnCount = Math.max(1, ...standardSeats.map((seat) => seat.number));
    const middleAisle = Math.floor(columnCount / 2);

    const pairs = [];
    for (const seat of standardSeats) {
      const nextSeat = standardSeats.find(
        (item) => item.row === seat.row && item.number === seat.number + 1,
      );
      if (seat.status === 'AVAILABLE' && nextSeat?.status === 'AVAILABLE' && seat.number !== middleAisle) {
        pairs.push([seat, nextSeat]);
      }
    }

    if (pairs.length === 0) {
      setNotice('Không còn 2 ghế liền nhau còn trống.');
      return;
    }

    const middleRowIndex = (rowLabels.length - 1) / 2;
    pairs.sort((pairA, pairB) => {
      const rowDiffA = Math.abs(rowLabels.indexOf(pairA[0].row) - middleRowIndex);
      const rowDiffB = Math.abs(rowLabels.indexOf(pairB[0].row) - middleRowIndex);
      return rowDiffA - rowDiffB;
    });

    setSelectedSeatIds([pairs[0][0].id, pairs[0][1].id]);
  }

  // Giữ ghế và chuyển sang bước xác nhận thanh toán
  async function handleHoldSeats() {
    if (submitting || selectedSeats.length === 0) return;

    setSubmitting(true);
    setExistingOrderId(null);
    try {
      const order = await api('/orders/holds', {
        method: 'POST',
        body: {
          showtimeId,
          seatIds: selectedSeats.map((seat) => seat.id),
        },
      });
      router.push('/orders/' + order.id);
    } catch (err) {
      if (err.code === 'ACTIVE_ORDER_EXISTS' && err.details?.orderId) {
        setExistingOrderId(err.details.orderId);
      }
      setNotice(err.message);
      reload();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Header
        title="Chọn ghế ngồi"
        subtitle="Bước 1 / 2 · Chọn tối đa 8 ghế"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 22 }}
      >
        {Boolean(error) && <MessageBox error>{error}</MessageBox>}

        {loading && !data ? (
          <LoadingView />
        ) : (
          <>
            {showtime && (
              <View style={styles.movieBanner}>
                <MoviePoster
                  movie={showtime}
                  variant="thumbnail"
                  style={{ width: 44, height: 62, borderRadius: 6 }}
                />
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontSize: 14, fontFamily: 'BeVietnamSemi' }}>
                    {showtime.title}
                  </AppText>
                  <AppText style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>
                    {showtime.ageRating} · {showtime.format} · {showtime.durationMinutes} phút
                  </AppText>
                  <AppText style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>
                    {showtime.cinemaName} · {formatTime(showtime.startsAt)} ·{' '}
                    {formatDate(showtime.startsAt)}
                  </AppText>
                </View>
              </View>
            )}

            {Boolean(myHeldOrderId) && (
              <AppButton
                secondary
                title="Tiếp tục đơn đang giữ ghế của bạn"
                onPress={() => router.push('/orders/' + myHeldOrderId)}
                style={{ marginTop: 12 }}
              />
            )}

            <SeatGrid
              seats={seats}
              selectedSeats={selectedSeats}
              onToggleSeat={toggleSeat}
            />

            <Pressable onPress={handleQuickPickPair} style={styles.quickPickButton}>
              <AppIcon name="spark" size={16} color={colors.amber} />
              <AppText style={{ fontSize: 12, color: colors.amber }}>
                Chọn nhanh 2 ghế giữa phòng
              </AppText>
            </Pressable>
          </>
        )}
      </ScrollView>

      <DockBar
        label={
          selectedSeats.length > 0
            ? `${selectedSeats.length} ghế · ${selectedSeats.map((s) => s.row + s.number).join(', ')}`
            : 'Chưa chọn ghế'
        }
        buttonTitle={submitting ? 'Đang giữ ghế…' : 'Tiếp tục'}
        disabled={selectedSeats.length === 0 || submitting}
        onPress={handleHoldSeats}
      >
        <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 19, color: colors.amber }}>
          {formatMoney(totalPrice)}
        </AppText>
      </DockBar>

      <BottomSheet title="Thông báo" visible={Boolean(notice)} onClose={() => setNotice('')}>
        <MessageBox>{notice}</MessageBox>
        {Boolean(existingOrderId) && (
          <AppButton
            title="Mở đơn đang giữ ghế"
            onPress={() => {
              setNotice('');
              router.push('/orders/' + existingOrderId);
            }}
            style={{ marginTop: 14 }}
          />
        )}
        <AppButton
          secondary
          title="Đóng"
          onPress={() => {
            setNotice('');
            reload();
          }}
          style={{ marginTop: 12 }}
        />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  movieBanner: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  quickPickButton: {
    width: '100%',
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#51412c',
    borderRadius: 9,
    padding: 11,
    backgroundColor: '#201c16',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
