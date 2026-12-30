import React, { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors } from '../../src/theme/colors';
import { formatDate, formatTime } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { Header, LoadingView, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { Chip } from '../../src/components/common/Chip';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { BookingFooter } from '../../src/components/booking/BookingComponents';

const labelStyle = { fontSize: 9, color: '#687383', letterSpacing: 1, marginBottom: 5 };
const valueStyle = { fontSize: 14, color: '#202630', fontFamily: 'BeVietnamSemi' };

// Màn hình hiển thị chi tiết vé điện tử kèm mã QR cho từng ghế đã thanh toán
export default function TicketDetailScreen() {
  const { id: orderId } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const ticketsQuery = useFetch(user ? '/orders/' + orderId + '/tickets' : null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!user) {
    return <Redirect href={{ pathname: '/login', params: { returnTo: '/ticket/' + orderId } }} />;
  }

  const tickets = ticketsQuery.data?.tickets || [];
  const order = ticketsQuery.data?.order || null;
  const movieInfo = order?.snapshot || null;
  const activeTicket = tickets[selectedIndex] || tickets[0] || null;

  const statusText =
    activeTicket?.status === 'VALID'
      ? 'Hợp lệ'
      : activeTicket?.status === 'CHECKED_IN'
        ? 'Đã sử dụng'
        : 'Vé đã hủy';

  return (
    <Screen>
      <Header
        title="Vé điện tử"
        subtitle="Đưa mã QR cho nhân viên khi vào rạp"
        onBack={() => router.replace('/(customer)/tickets')}
        right={
          activeTicket && (
            <AppText
              style={{
                fontSize: 10,
                color: activeTicket.status === 'VALID' ? '#72c99a' : colors.muted,
                backgroundColor: '#72c99a12',
                padding: 6,
                borderRadius: 5,
              }}
            >
              ✓ {statusText}
            </AppText>
          )
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 22 }}>
        {ticketsQuery.loading && !ticketsQuery.data ? (
          <LoadingView />
        ) : ticketsQuery.error ? (
          <View style={{ padding: 20, gap: 12 }}>
            <MessageBox error>{ticketsQuery.error}</MessageBox>
            <AppButton title="Thử lại" onPress={ticketsQuery.reload} />
          </View>
        ) : !activeTicket || !movieInfo ? (
          <View style={{ padding: 20, gap: 12 }}>
            <MessageBox>Đơn này chưa có vé được phát hành.</MessageBox>
            <AppButton
              title="Xem trạng thái đơn"
              onPress={() => router.replace('/orders/' + orderId)}
            />
          </View>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 17 }}
            >
              {tickets.map((ticket, index) => (
                <Chip
                  key={ticket.id}
                  active={activeTicket.id === ticket.id}
                  onPress={() => setSelectedIndex(index)}
                >
                  Vé {index + 1} · Ghế {ticket.label}
                </Chip>
              ))}
            </ScrollView>

            <View
              style={{
                marginHorizontal: 20,
                borderRadius: 16,
                overflow: 'hidden',
                backgroundColor: '#eee9dd',
              }}
            >
              <View style={{ height: 115, overflow: 'hidden' }}>
                <MoviePoster
                  movie={movieInfo}
                  variant="poster"
                  style={{ position: 'absolute', inset: 0 }}
                />
                <View style={{ position: 'absolute', bottom: 16, left: 18, right: 16 }}>
                  <AppText
                    style={{
                      fontSize: 8,
                      letterSpacing: 1.5,
                      color: colors.amber,
                      marginBottom: 4,
                    }}
                  >
                    CINEMA E-TICKET
                  </AppText>
                  <AppText style={{ fontSize: 25, fontFamily: 'BeVietnamHeavy', lineHeight: 30 }}>
                    {movieInfo.title.toLocaleUpperCase('vi-VN')}
                  </AppText>
                </View>
              </View>

              <View style={{ padding: 17 }}>
                <AppText style={labelStyle}>RẠP CHIẾU</AppText>
                <AppText style={valueStyle}>{movieInfo.cinemaName}</AppText>
                <AppText style={{ fontSize: 10, color: '#687383', marginTop: 4 }}>
                  {movieInfo.address}
                </AppText>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, marginTop: 14 }}>
                  <View style={{ width: '50%' }}>
                    <AppText style={labelStyle}>NGÀY CHIẾU</AppText>
                    <AppText style={valueStyle}>
                      {formatDate(movieInfo.startsAt)}/{new Date(movieInfo.startsAt).getFullYear()}
                    </AppText>
                  </View>
                  <View style={{ width: '50%' }}>
                    <AppText style={labelStyle}>GIỜ CHIẾU</AppText>
                    <AppText style={valueStyle}>{formatTime(movieInfo.startsAt)}</AppText>
                  </View>
                  <View style={{ width: '50%' }}>
                    <AppText style={labelStyle}>PHÒNG</AppText>
                    <AppText style={valueStyle}>{movieInfo.auditoriumName}</AppText>
                  </View>
                  <View style={{ width: '50%' }}>
                    <AppText style={labelStyle}>GHẾ</AppText>
                    <AppText style={valueStyle}>{activeTicket.label}</AppText>
                  </View>
                </View>
              </View>

              <View
                style={{
                  borderTopWidth: 1,
                  borderColor: '#b7b3aa',
                  borderStyle: 'dashed',
                }}
              />

              <View style={{ alignItems: 'center', paddingVertical: 18, gap: 11 }}>
                <Image
                  source={{ uri: activeTicket.qrImage }}
                  style={{ width: 165, height: 165, borderRadius: 4, backgroundColor: '#ffffff' }}
                />
                <AppText selectable style={{ fontSize: 12, color: '#202630', letterSpacing: 1 }}>
                  {activeTicket.code}
                </AppText>
                <AppText style={{ fontSize: 10, color: '#687383', textAlign: 'center' }}>
                  Nhân viên có thể quét mã QR hoặc nhập mã vé ở trên để xác nhận vào rạp.
                </AppText>
                <AppText
                  style={{
                    fontSize: 10,
                    color: '#23695b',
                    backgroundColor: '#d4e8dd',
                    borderRadius: 5,
                    paddingVertical: 5,
                    paddingHorizontal: 10,
                  }}
                >
                  ● Vé {selectedIndex + 1}/{tickets.length} · {statusText}
                </AppText>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <BookingFooter>
        <AppButton
          title="Về Vé của tôi"
          icon="ticket"
          onPress={() => router.replace('/(customer)/tickets')}
        />
      </BookingFooter>
    </Screen>
  );
}
