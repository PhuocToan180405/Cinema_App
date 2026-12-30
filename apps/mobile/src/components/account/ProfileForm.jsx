import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { MessageBox } from '../common/ScreenLayout';

// Form cập nhật tên hiển thị và xác minh email bằng mã OTP 6 số
export function ProfileForm() {
  const { user, api, updateProfile, verifyEmail } = useAuth();
  const [name, setName] = useState(user.name);
  const [otpCode, setOtpCode] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Cập nhật tên hiển thị của người dùng
  async function handleSaveName() {
    if (name.trim().length < 2) {
      setError('Tên cần ít nhất 2 ký tự.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateProfile(name.trim());
      setMessage('Đã lưu thông tin cá nhân.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Gửi lại mã OTP xác minh đến email tài khoản
  async function handleSendOtp() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await api('/auth/email/request', { method: 'POST' });
      setShowOtpInput(true);
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Xác minh email bằng mã OTP người dùng đã nhập
  async function handleVerifyOtp() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await verifyEmail(otpCode);
      setOtpCode('');
      setMessage('Đã xác minh email thành công.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 14 }}>
      <View>
        <AppText style={commonStyles.label}>Tên hiển thị</AppText>
        <TextInput
          style={commonStyles.input}
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          editable={!busy}
        />
      </View>

      <AppText style={commonStyles.mutedText}>{user.email}</AppText>
      <AppButton title="Lưu thông tin" loading={busy} onPress={handleSaveName} />

      {Boolean(error) && <MessageBox error>{error}</MessageBox>}
      {Boolean(message) && <MessageBox>{message}</MessageBox>}

      <AppText style={{ color: user.emailVerifiedAt ? '#72c99a' : colors.muted }}>
        {user.emailVerifiedAt ? 'Email đã xác minh' : 'Email chưa xác minh'}
      </AppText>

      {!user.emailVerifiedAt && (
        <>
          {showOtpInput && (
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
              <AppButton
                title="Xác minh email"
                disabled={busy || otpCode.length !== 6}
                onPress={handleVerifyOtp}
              />
            </>
          )}
          <AppButton
            secondary
            title={showOtpInput ? 'Gửi lại mã OTP' : 'Gửi mã OTP xác minh'}
            disabled={busy}
            onPress={handleSendOtp}
          />
        </>
      )}
    </View>
  );
}
