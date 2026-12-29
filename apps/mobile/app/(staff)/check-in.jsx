import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { Content, Header, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { MovieSummaryCard, SummaryRow } from '../../src/components/booking/BookingComponents';

export default function StaffCheckInScreen() {
  const router = useRouter();
  const { user, api, signOut } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const isAdmin = hasRole(user, 'ADMIN');

  const [ticketCode, setTicketCode] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [ticketPreview, setTicketPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleStartCamera() {
    setNotice('');
    try {
      const granted = permission?.granted ? permission : await requestPermission();
      if (granted.granted) {
        setCameraOpen(true);
      } else {
        setNotice('Chưa được cấp quyền camera. Bạn có thể nhập mã vé bằng tay bên dưới.');
        setIsSuccess(false);
      }
    } catch {
      setNotice('Không mở được camera trên thiết bị này. Hãy nhập mã vé bên dưới.');
      setIsSuccess(false);
    }
  }

  // Bước 1: Kiểm tra mã vé
  async function handleInspectTicket(codeToCheck) {
    const cleanCode = codeToCheck.trim();
    if (!cleanCode || busy) return;

    setBusy(true);
    setCameraOpen(false);
    setNotice('');
    setIsSuccess(false);
    setTicketPreview(null);

    try {
      const data = await api('/staff/tickets/inspect', {
        method: 'POST',
        body: { code: cleanCode },
      });
      setTicketPreview(data);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Bước 2: Xác nhận cho khách vào rạp
  async function handleConfirmCheckIn() {
    if (!ticketPreview || busy) return;

    setBusy(true);
    setNotice('');
    try {
      await api('/staff/tickets/check-in', {
        method: 'POST',
        body: { code: ticketPreview.code },
      });
      setNotice(`Đã soát vé thành công · Ghế ${ticketPreview.label} (${ticketPreview.code})`);
      setIsSuccess(true);
      setTicketPreview(null);
      setTicketCode('');
    } catch (err) {
      setNotice(err.message);
      setIsSuccess(false);
      setTicketPreview(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await signOut();
    router.replace('/');
  }

  return (
    <Screen>
      <Header
        title="Kiểm vé QR"
        subtitle={user ? `${user.name} · Nhân viên soát vé` : 'Khu vực nhân viên soát vé'}
        onBack={isAdmin ? () => router.replace('/(admin)/(tabs)/more') : undefined}
        right={
          <AppText
            style={{
              fontSize: 10,
              color: colors.amber,
              backgroundColor: '#f4b86015',
              paddingVertical: 4,
              paddingHorizontal: 8,
              borderRadius: 5,
            }}
          >
            {isAdmin ? 'QUẢN TRỊ' : 'NHÂN VIÊN'}
          </AppText>
        }
      />

      <Content>
        <View
          style={{
            width: 260,
            height: 260,
            maxWidth: '100%',
            alignSelf: 'center',
            marginTop: 12,
            marginBottom: 14,
            borderRadius: 16,
            backgroundColor: '#10151c',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {cameraOpen && permission?.granted ? (
            <CameraView
              style={{ position: 'absolute', inset: 0 }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => {
                setTicketCode(data);
                handleInspectTicket(data);
              }}
            />
          ) : (
            <AppIcon name="qr" size={56} color="#6a7482" />
          )}
        </View>

        <AppButton
          secondary
          title={cameraOpen ? 'Tắt camera' : 'Bật camera quét mã QR'}
          onPress={() => {
            if (cameraOpen) {
              setCameraOpen(false);
            } else {
              handleStartCamera();
            }
          }}
        />

        <View style={commonStyles.divider} />

        <AppText style={commonStyles.label}>Hoặc nhập mã vé thủ công</AppText>
        <TextInput
          style={commonStyles.input}
          value={ticketCode}
          onChangeText={(value) => {
            setTicketCode(value);
            setTicketPreview(null);
          }}
          placeholder="VD: VE-A1B2C3D4E5F6"
          placeholderTextColor={colors.muted}
          autoCapitalize="characters"
          autoCorrect={false}
        />

        <AppButton
          title="Kiểm tra mã vé"
          icon="qr"
          disabled={ticketCode.trim().length < 4}
          loading={busy}
          onPress={() => handleInspectTicket(ticketCode)}
        />

        {Boolean(notice) && <MessageBox error={!isSuccess}>{notice}</MessageBox>}

        {!isAdmin && (
          <AppButton
            secondary
            icon="logout"
            title="Đăng xuất"
            onPress={handleLogout}
            style={{ marginTop: 18 }}
          />
        )}
      </Content>

      <BottomSheet
        title="Thông tin vé hợp lệ"
        visible={Boolean(ticketPreview)}
        onClose={() => setTicketPreview(null)}
      >
        {ticketPreview && (
          <View style={{ gap: 14 }}>
            <MovieSummaryCard snapshot={ticketPreview.snapshot} />
            <SummaryRow label="Ghế" value={ticketPreview.label} />
            <SummaryRow label="Mã vé" value={ticketPreview.code} />
            <MessageBox>
              Vé hợp lệ và chưa được sử dụng. Bấm xác nhận khi cho khách vào phòng chiếu.
            </MessageBox>
            <AppButton title="Xác nhận vào rạp" loading={busy} onPress={handleConfirmCheckIn} />
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}
