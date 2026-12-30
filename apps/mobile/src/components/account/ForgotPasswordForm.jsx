import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { apiRequest } from '../../services/api';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { MessageBox } from '../common/ScreenLayout';

// Form quên mật khẩu: gửi OTP qua email rồi đặt lại mật khẩu mới
export function ForgotPasswordForm({ initialEmail = '', onDone }) {
  const [email, setEmail] = useState(initialEmail);
  const [step, setStep] = useState('request'); // 'request' | 'verify' | 'done'
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Gửi yêu cầu nhận mã OTP đặt lại mật khẩu qua email
  async function handleRequestOtp() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/auth/password/forgot', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setStep('verify');
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Xác thực mã OTP và lưu mật khẩu mới
  async function handleResetPassword() {
    if (otpCode.length !== 6) {
      setError('Mã OTP gồm 6 chữ số.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới cần ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await apiRequest('/auth/password/reset', {
        method: 'POST',
        body: { email: email.trim(), code: otpCode, password: newPassword },
      });
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (step === 'done') {
    return (
      <View style={{ gap: 14 }}>
        <MessageBox>Đã đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.</MessageBox>
        <AppButton title="Về đăng nhập" onPress={() => onDone(email)} />
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <AppText style={commonStyles.mutedText}>
        Nhập email đã đăng ký để nhận mã OTP 6 chữ số đặt lại mật khẩu.
      </AppText>

      <View>
        <AppText style={commonStyles.label}>Email khôi phục</AppText>
        <TextInput
          style={commonStyles.input}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      </View>

      {step === 'verify' && (
        <>
          <View>
            <AppText style={commonStyles.label}>Mã OTP (6 chữ số)</AppText>
            <TextInput
              style={commonStyles.input}
              placeholderTextColor={colors.muted}
              value={otpCode}
              onChangeText={(text) => setOtpCode(text.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
            />
          </View>

          <View>
            <AppText style={commonStyles.label}>Mật khẩu mới</AppText>
            <TextInput
              style={commonStyles.input}
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
          </View>

          <View>
            <AppText style={commonStyles.label}>Nhập lại mật khẩu mới</AppText>
            <TextInput
              style={commonStyles.input}
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          </View>
        </>
      )}

      {Boolean(error) && <MessageBox error>{error}</MessageBox>}
      {Boolean(message) && <MessageBox>{message}</MessageBox>}

      {step === 'verify' && (
        <AppButton title="Đặt lại mật khẩu" loading={busy} onPress={handleResetPassword} />
      )}

      <AppButton
        title={step === 'verify' ? 'Gửi lại mã OTP' : 'Gửi mã OTP'}
        secondary={step === 'verify'}
        disabled={busy}
        onPress={handleRequestOtp}
      />
    </View>
  );
}
