import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useFetch } from '../../src/hooks/useFetch';
import { commonStyles } from '../../src/theme/colors';
import { formatMoney } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { AdminFormScreen } from '../../src/components/admin/AdminFormScreen';
import {
  MovieSummaryCard,
  ORDER_STATUS_LABELS,
  OrderSummary,
  SummaryRow,
} from '../../src/components/booking/BookingComponents';

// Màn hình xem chi tiết một đơn vé và trạng thái soát vé của từng ghế
export default function AdminOrderDetailScreen() {
  const { id: orderId } = useLocalSearchParams();
  const orderQuery = useFetch('/admin/orders/' + orderId);
  const order = orderQuery.data;

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/orders"
      title="Chi tiết đơn vé"
      subtitle={order?.code}
    >
      {orderQuery.loading && !order ? (
        <LoadingView />
      ) : orderQuery.error ? (
        <MessageBox error>{orderQuery.error}</MessageBox>
      ) : order ? (
        <View style={{ gap: 15 }}>
          <MessageBox>Trạng thái: {ORDER_STATUS_LABELS[order.status] || order.status}</MessageBox>

          <MovieSummaryCard snapshot={order.snapshot} />
          <OrderSummary order={order} />

          <AppText style={commonStyles.heading}>Khách hàng & thanh toán</AppText>
          <SummaryRow label="Khách hàng" value={order.customerName} />
          <SummaryRow label="Email" value={order.customerEmail} />
          <SummaryRow
            label="Phương thức"
            value={order.payment ? order.payment.provider : 'Chưa thanh toán'}
          />
          <SummaryRow
            label="Đã thu"
            value={formatMoney(order.payment?.amountReceived || 0)}
            highlight
          />

          {order.tickets?.length > 0 && (
            <>
              <AppText style={commonStyles.heading}>Danh sách mã vé</AppText>
              {order.tickets.map((ticket) => (
                <SummaryRow
                  key={ticket.id}
                  label={ticket.code}
                  value={ticket.status === 'CHECKED_IN' ? 'Đã soát vé' : ticket.status}
                />
              ))}
            </>
          )}

          <AppButton secondary title="Tải lại" onPress={orderQuery.reload} />
        </View>
      ) : null}
    </AdminFormScreen>
  );
}
