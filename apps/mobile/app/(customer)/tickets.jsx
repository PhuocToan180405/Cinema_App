import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { AppButton } from '../../src/components/common/AppButton';
import {
  Content,
  EmptyState,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../src/components/common/ScreenLayout';
import { Chip } from '../../src/components/common/Chip';
import { OrderCard } from '../../src/components/booking/BookingComponents';

// Màn hình Vé của tôi phân tách vé sắp chiếu và lịch sử vé đã xem
export default function TicketsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [showHistory, setShowHistory] = useState(false);

  const ordersPath = user ? '/orders?view=' + (showHistory ? 'history' : 'upcoming') : null;
  const ordersQuery = useFetch(ordersPath, []);
  const orders = ordersQuery.data || [];

  return (
    <Screen>
      <Header title="Vé của tôi" subtitle="Những cuộc hẹn với màn ảnh" />

      <View style={{ flexDirection: 'row', gap: 7, marginHorizontal: 20, marginBottom: 18 }}>
        <Chip
          active={!showHistory}
          onPress={() => setShowHistory(false)}
          style={{ flex: 1, alignItems: 'center' }}
        >
          Sắp tới
        </Chip>
        <Chip
          active={showHistory}
          onPress={() => setShowHistory(true)}
          style={{ flex: 1, alignItems: 'center' }}
        >
          Lịch sử
        </Chip>
      </View>

      <Content>
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onPress={() =>
              router.push((order.status === 'CONFIRMED' ? '/ticket/' : '/orders/') + order.id)
            }
          />
        ))}

        {Boolean(ordersQuery.error) && (
          <>
            <MessageBox error>{ordersQuery.error}</MessageBox>
            <AppButton secondary title="Thử lại" onPress={ordersQuery.reload} />
          </>
        )}

        {ordersQuery.loading && <LoadingView />}

        {!ordersQuery.loading && !ordersQuery.error && orders.length === 0 && (
          <EmptyState
            title={showHistory ? 'Chưa có lịch sử đặt vé' : 'Chưa có vé nào'}
            description="Chọn một bộ phim bạn yêu thích và đặt vé ngay."
            actionTitle={user ? 'Khám phá phim' : 'Đăng nhập để xem vé'}
            onAction={() => router.push(user ? '/explore' : '/login')}
          />
        )}
      </Content>
    </Screen>
  );
}
