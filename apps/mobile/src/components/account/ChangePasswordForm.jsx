import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { MessageBox } from '../common/ScreenLayout';

// Form đổi mật khẩu cho tài khoản đang đăng nhập
export function ChangePasswordForm() {
  const { changePassword } = useAuth();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Kiểm tra mật khẩu mới và gửi yêu cầu đổi mật khẩu lên server
  async function handleChangePassword() {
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
      await changePassword({ currentPassword, password: newPassword });
      router.replace('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 14 }}>
      <AppText style={commonStyles.mutedText}>
        Sau khi đổi mật khẩu, bạn cần đăng nhập lại bằng mật khẩu mới.
      </AppText>

      <View>
        <AppText style={commonStyles.label}>Mật khẩu hiện tại</AppText>
        <TextInput
          style={commonStyles.input}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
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

      {Boolean(error) && <MessageBox error>{error}</MessageBox>}
      <AppButton title="Lưu mật khẩu mới" loading={busy} onPress={handleChangePassword} />
    </View>
  );
}
