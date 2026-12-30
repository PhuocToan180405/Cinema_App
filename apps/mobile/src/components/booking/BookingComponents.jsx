import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, commonStyles } from '../../theme/colors';
import { formatDate, formatMoney, formatTime } from '../../utils/format';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { MoviePoster } from '../movie/MoviePoster';

export const ORDER_STATUS_LABELS = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã thanh toán',
  EXPIRED: 'Hết thời gian giữ ghế',
  CANCELLED: 'Đã hủy',
};

// Hiển thị thẻ tóm tắt phim, rạp và giờ chiếu trong đơn đặt vé
export function MovieSummaryCard({ snapshot }) {
  if (!snapshot) return null;

  return (
    <View
      style={{
        padding: 14,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        backgroundColor: colors.surface,
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
      }}
    >
      <MoviePoster
        movie={snapshot}
        variant="thumbnail"
        style={{ width: 44, height: 62, borderRadius: 6 }}
      />
      <View style={{ flex: 1 }}>
        <AppText style={{ fontSize: 14, fontFamily: 'BeVietnamSemi' }}>{snapshot.title}</AppText>
        <AppText style={[commonStyles.mutedText, { marginTop: 5 }]}>
          {snapshot.ageRating} · {snapshot.format} · {snapshot.durationMinutes} phút
        </AppText>
        <AppText style={commonStyles.mutedText}>
          {snapshot.cinemaName} · {formatTime(snapshot.startsAt)} · {formatDate(snapshot.startsAt)}
        </AppText>
      </View>
    </View>
  );
}

// Hiển thị một dòng thông tin (nhãn bên trái, giá trị bên phải)
export function SummaryRow({ label, value, highlight = false }) {
  const rowStyle = {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    paddingVertical: 10,
  };
  if (highlight) {
    rowStyle.borderTopWidth = 1;
    rowStyle.borderColor = colors.border;
    rowStyle.marginTop = 5;
  }

  return (
    <View style={rowStyle}>
      <AppText style={{ color: highlight ? colors.text : colors.muted, fontSize: 12, flex: 1 }}>
        {label}
      </AppText>
      <AppText
        style={{
          fontFamily: 'BeVietnamSemi',
          color: highlight ? colors.amber : colors.text,
          fontSize: highlight ? 19 : 12,
          flexShrink: 1,
          textAlign: 'right',
        }}
      >
        {value}
      </AppText>
    </View>
  );
}

// Hiển thị chi tiết danh sách ghế và tổng tiền của đơn hàng
export function OrderSummary({ order }) {
  const seatLabels = (order.items || []).map((item) => item.label).join(', ');

  return (
    <View>
      <SummaryRow
        label="Phòng chiếu"
        value={`${order.snapshot.auditoriumName} · ${order.snapshot.format}`}
      />
      <SummaryRow label="Ghế đã chọn" value={seatLabels} />
      <SummaryRow label={`${order.items.length} vé xem phim`} value={formatMoney(order.total)} />
      <SummaryRow label="Tổng thanh toán" value={formatMoney(order.total)} highlight />
    </View>
  );
}

// Thanh chân trang cố định phía dưới màn hình đặt vé
export function BookingFooter({ children }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: 13,
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderColor: colors.border,
        backgroundColor: '#10141c',
        gap: 8,
        paddingBottom: Math.max(23, insets.bottom + 8),
      }}
    >
      {children}
    </View>
  );
}

// Thẻ hiển thị một đơn vé trong danh sách vé của khách hàng
export function OrderCard({ order, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        padding: 14,
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        marginBottom: 12,
      }}
    >
      <MoviePoster
        movie={order.snapshot}
        variant="thumbnail"
        style={{ width: 67, height: 98, borderRadius: 6 }}
      />
      <View style={{ flex: 1 }}>
        <AppText style={{ fontFamily: 'BeVietnamSemi' }}>{order.snapshot.title}</AppText>
        <AppText style={[commonStyles.mutedText, { marginTop: 6 }]}>
          {order.snapshot.cinemaName}
          {'\n'}
          {formatTime(order.snapshot.startsAt)} · {formatDate(order.snapshot.startsAt)}
          {'\n'}Ghế {order.seats}
        </AppText>
        <AppText style={{ fontSize: 10, color: colors.amber, marginTop: 7 }}>
          {ORDER_STATUS_LABELS[order.status] || order.status}
        </AppText>
        <AppText style={[commonStyles.mutedText, { fontSize: 9 }]}>{order.code}</AppText>
      </View>
      <AppIcon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}
