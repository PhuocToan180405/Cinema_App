import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { colors, commonStyles } from '../src/theme/colors';
import { AppText } from '../src/components/common/AppText';
import { AppIcon } from '../src/components/common/AppIcon';
import { AppButton } from '../src/components/common/AppButton';
import { Content, Header, MessageBox, Screen } from '../src/components/common/ScreenLayout';

// Màn hình yêu cầu nhập mã OTP 6 chữ số để xác minh email sau khi đăng ký
export default function VerifyEmailScreen() {
  const router = useRouter();
  const { user, api, verifyEmail, signOut } = useAuth();

  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!user) {
    return null;
  }

  // Kiểm tra mã OTP và hoàn tất xác minh email cho tài khoản
  async function handleVerify() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await verifyEmail(otpCode);
      setOtpCode('');
      router.replace('/(customer)/profile');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Yêu cầu server gửi lại mã OTP xác minh mới về email
  async function handleResendOtp() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await api('/auth/email/request', { method: 'POST' });
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Đăng xuất tài khoản chưa xác minh và quay lại trang đăng nhập
  async function handleLogout() {
    await signOut();
    router.replace('/login');
  }

  return (
    <Screen>
      <Header title="Xác minh email" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Content>
          <View style={{ alignItems: 'center', paddingVertical: 24, gap: 14 }}>
            <View
              style={{
                backgroundColor: '#362a1c',
                borderColor: '#61492d',
                borderWidth: 1,
                borderRadius: 20,
                padding: 20,
              }}
            >
              <AppIcon name="ticket" size={34} color={colors.amber} />
            </View>
            <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 22, textAlign: 'center' }}>
              Nhập mã OTP xác minh
            </AppText>
            <AppText style={{ color: colors.amber, textAlign: 'center' }}>{user.email}</AppText>
            <AppText style={[commonStyles.mutedText, { textAlign: 'center', lineHeight: 22 }]}>
              Nhập mã OTP 6 chữ số đã gửi về email của bạn.
            </AppText>
          </View>

          <View>
            <AppText style={commonStyles.label}>Mã OTP (6 chữ số)</AppText>
            <TextInput
              style={[commonStyles.input, { textAlign: 'center', fontSize: 24, letterSpacing: 6 }]}
              value={otpCode}
              onChangeText={(text) => setOtpCode(text.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor={colors.muted}
              editable={!busy}
            />
          </View>

          {Boolean(error) && <MessageBox error>{error}</MessageBox>}
          {Boolean(message) && <MessageBox>{message}</MessageBox>}

          <AppButton
            title="Xác minh và tiếp tục"
            loading={busy}
            disabled={otpCode.length !== 6}
            onPress={handleVerify}
          />
          <AppButton secondary title="Gửi lại mã OTP" disabled={busy} onPress={handleResendOtp} />
          <AppButton
            secondary
            title="Đăng xuất / dùng email khác"
            disabled={busy}
            onPress={handleLogout}
          />
        </Content>
      </KeyboardAvoidingView>
    </Screen>
  );
}
