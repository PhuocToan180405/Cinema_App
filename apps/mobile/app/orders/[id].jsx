import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { formatMoney } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import {
  Content,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import {
  BookingFooter,
  MovieSummaryCard,
  OrderSummary,
  SummaryRow,
} from '../../src/components/booking/BookingComponents';

const NativeWebView = Platform.OS === 'web' ? null : require('react-native-webview').WebView;

export default function CheckoutScreen() {
  const { id: orderId } = useLocalSearchParams();
  const router = useRouter();
  const { user, api } = useAuth();

  const orderQuery = useFetch(user ? '/orders/' + orderId : null);
  const paymentInfoQuery = useFetch(user ? '/payments/availability' : null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [vnpayUrl, setVnpayUrl] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  // Đếm ngược thời gian giữ ghế 7 phút
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!user) {
    return <Redirect href={{ pathname: '/login', params: { returnTo: '/orders/' + orderId } }} />;
  }

  const order = orderQuery.data;
  const vnpayConfigured = Boolean(paymentInfoQuery.data?.vnpayConfigured);

  const remainingSeconds = order
    ? Math.max(0, Math.ceil((Date.parse(order.expiresAt) - nowMs) / 1000))
    : 0;
  const isPending = order?.status === 'PENDING_PAYMENT';
  const isConfirmed = order?.status === 'CONFIRMED';
  const isExpired = order?.status === 'EXPIRED' || (isPending && remainingSeconds === 0);

  const minutesText = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secondsText = String(remainingSeconds % 60).padStart(2, '0');

  // Thanh toán qua cổng VNPAY ngay trong ứng dụng (WebView)
  async function handleVnpayPayment() {
    setBusy(true);
    setError('');
    try {
      const updatedOrder = await api('/orders/' + orderId + '/payment', { method: 'POST' });
      const checkoutUrl = updatedOrder.payment?.checkoutUrl;
      if (checkoutUrl) {
        if (Platform.OS === 'web' || !NativeWebView) {
          await Linking.openURL(checkoutUrl);
          await orderQuery.reload();
        } else {
          setVnpayUrl(checkoutUrl);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCloseVnpay() {
    setVnpayUrl('');
    await orderQuery.reload();
  }

  // Hủy đơn giữ ghế
  async function handleCancelOrder() {
    setBusy(true);
    setError('');
    try {
      await api('/orders/' + orderId + '/cancel', { method: 'POST' });
      setShowCancelModal(false);
      await orderQuery.reload();
    } catch (err) {
      setError(err.message);
      setShowCancelModal(false);
    } finally {
      setBusy(false);
    }
  }

  const pageTitle = isConfirmed
    ? 'Đặt vé thành công'
    : isExpired || order?.status === 'CANCELLED'
      ? 'Đơn chưa hoàn tất'
      : 'Xác nhận & thanh toán';

  return (
    <Screen>
      <Header
        title={pageTitle}
        subtitle={isPending ? 'Bước 2 / 2 · Thanh toán giữ ghế' : undefined}
        onBack={() => router.replace('/(customer)/tickets')}
      />

      {!order ? (
        <Content>
          {orderQuery.error ? (
            <>
              <MessageBox error>{orderQuery.error}</MessageBox>
              <AppButton title="Thử lại" onPress={orderQuery.reload} />
            </>
          ) : (
            <LoadingView />
          )}
        </Content>
      ) : (
        <>
          <Content>
            {Boolean(error || orderQuery.error) && (
              <MessageBox error>{error || orderQuery.error}</MessageBox>
            )}

            {isConfirmed ? (
              <>
                <View style={[commonStyles.centerBox, { minHeight: 240, paddingVertical: 20 }]}>
                  <AppIcon name="check" size={52} color="#72c99a" />
                  <AppText
                    style={{ fontFamily: 'BeVietnamBold', fontSize: 25, textAlign: 'center' }}
                  >
                    Đặt vé thành công!
                  </AppText>
                  <AppText style={{ color: colors.muted, textAlign: 'center' }}>
                    Vé QR của bạn đã sẵn sàng trong mục Vé của tôi.
                  </AppText>
                </View>

                <MovieSummaryCard snapshot={order.snapshot} />
                <SummaryRow label="Ghế" value={order.items.map((item) => item.label).join(', ')} />
                <SummaryRow label="Tổng đã thanh toán" value={formatMoney(order.total)} highlight />
                <SummaryRow label="Mã đơn" value={order.code} />
              </>
            ) : (
              <>
                {isPending && !isExpired ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: 9,
                      alignItems: 'center',
                      padding: 12,
                      backgroundColor: '#302619',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#594329',
                    }}
                  >
                    <AppIcon name="clock" size={18} color={colors.amber} />
                    <AppText style={{ flex: 1, color: colors.amber }}>
                      Ghế của bạn được giữ trong
                    </AppText>
                    <AppText
                      style={{ fontFamily: 'BeVietnamBold', color: colors.amber, fontSize: 18 }}
                    >
                      {minutesText}:{secondsText}
                    </AppText>
                  </View>
                ) : (
                  <MessageBox error>
                    {isExpired
                      ? 'Thời gian giữ ghế đã hết. Vui lòng chọn lại ghế.'
                      : 'Đơn đã bị hủy.'}
                  </MessageBox>
                )}

                <MovieSummaryCard snapshot={order.snapshot} />
                <OrderSummary order={order} />

                {isPending && !isExpired && (
                  <>
                    {!paymentInfoQuery.loading && !vnpayConfigured && (
                      <MessageBox error>
                        Cổng thanh toán VNPAY chưa được cấu hình. Vui lòng kiểm tra lại máy chủ.
                      </MessageBox>
                    )}
                    <AppButton
                      secondary
                      title="Hủy đơn giữ ghế"
                      onPress={() => setShowCancelModal(true)}
                    />
                  </>
                )}
              </>
            )}
          </Content>

          <BookingFooter>
            {isConfirmed ? (
              <AppButton
                title="Xem vé QR của tôi"
                icon="ticket"
                onPress={() => router.push('/ticket/' + orderId)}
              />
            ) : isPending && !isExpired ? (
              <>
                <AppButton
                  title={`Thanh toán VNPAY · ${formatMoney(order.total)}`}
                  iconRight="lock"
                  loading={busy}
                  disabled={!vnpayConfigured}
                  onPress={handleVnpayPayment}
                />
                {vnpayConfigured && (
                  <AppButton
                    secondary
                    title="Kiểm tra lại trạng thái đơn"
                    onPress={orderQuery.reload}
                  />
                )}
              </>
            ) : (
              <AppButton
                title="Chọn lại ghế"
                icon="refresh"
                onPress={() => router.replace('/seats/' + order.showtimeId)}
              />
            )}

            <Pressable
              onPress={() => router.replace('/(customer)/tickets')}
              style={{ alignItems: 'center', padding: 6 }}
            >
              <AppText style={{ color: colors.muted, fontSize: 11 }}>Quay lại Vé của tôi</AppText>
            </Pressable>
          </BookingFooter>
        </>
      )}

      <BottomSheet
        title="Hủy đơn giữ ghế"
        visible={showCancelModal}
        onClose={() => setShowCancelModal(false)}
      >
        <MessageBox>Ghế đang giữ sẽ được mở lại cho người khác. Bạn chắc chắn muốn hủy?</MessageBox>
        <AppButton
          title="Xác nhận hủy"
          loading={busy}
          onPress={handleCancelOrder}
          style={{ marginTop: 14 }}
        />
      </BottomSheet>

      <Modal
        visible={Boolean(vnpayUrl)}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseVnpay}
      >
        <Screen>
          <Header title="Thanh toán VNPAY" onBack={handleCloseVnpay} />
          {Boolean(vnpayUrl) && NativeWebView && (
            <NativeWebView
              source={{ uri: vnpayUrl }}
              style={{ flex: 1, backgroundColor: '#ffffff' }}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              renderLoading={() => (
                <View
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: colors.background,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ActivityIndicator color={colors.amber} size="large" />
                </View>
              )}
              onShouldStartLoadWithRequest={(request) => {
                if (request.url?.startsWith('cinema://')) {
                  handleCloseVnpay();
                  return false;
                }
                return true;
              }}
              onLoadEnd={({ nativeEvent }) => {
                if (nativeEvent.url?.includes('/api/v1/payments/vnpay/return')) {
                  handleCloseVnpay();
                }
              }}
            />
          )}
        </Screen>
      </Modal>
    </Screen>
  );
}
