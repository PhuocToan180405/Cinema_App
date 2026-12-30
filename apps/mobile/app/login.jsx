import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { hasRole } from '@cinema/contracts';
import { useAuth } from '../src/context/AuthContext';
import { colors, commonStyles } from '../src/theme/colors';
import { AppText } from '../src/components/common/AppText';
import { AppButton } from '../src/components/common/AppButton';
import { Content, Header, MessageBox, Screen } from '../src/components/common/ScreenLayout';
import { BottomSheet } from '../src/components/common/BottomSheet';
import { ForgotPasswordForm } from '../src/components/account/ForgotPasswordForm';

// Màn hình Đăng nhập, Đăng ký tài khoản mới và Quên mật khẩu
export default function LoginScreen() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams();
  const { signIn, notice } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  // Gửi thông tin đăng nhập hoặc đăng ký và điều hướng theo vai trò tài khoản
  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      const credentials = {
        email: email.trim(),
        password,
      };
      if (mode === 'register') {
        credentials.name = name.trim();
      }

      const result = await signIn(mode, credentials);
      setPassword('');

      if (result.user.requiresEmailVerification) {
        router.replace('/verify-email');
      } else if (hasRole(result.user, 'ADMIN')) {
        router.replace('/(admin)/(tabs)/dashboard');
      } else if (hasRole(result.user, 'STAFF')) {
        router.replace('/(staff)/check-in');
      } else if (typeof returnTo === 'string' && returnTo.startsWith('/')) {
        router.replace(returnTo);
      } else {
        router.replace('/(customer)/profile');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Header
        title={mode === 'login' ? 'Chào bạn trở lại' : 'Tạo tài khoản'}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Content>
          <View style={{ paddingVertical: 24, alignItems: 'center' }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderWidth: 1,
                borderColor: colors.amber,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <AppText style={{ fontFamily: 'BeVietnamBold', fontSize: 26, color: colors.amber }}>
                C
              </AppText>
            </View>
            <AppText
              style={{
                fontFamily: 'BeVietnamSemi',
                fontSize: 24,
                textAlign: 'center',
                marginBottom: 10,
              }}
            >
              {mode === 'register' ? 'Một chỗ dành cho bạn.' : 'Sẵn sàng cho\nmột buổi tối hay?'}
            </AppText>
            <AppText style={{ fontSize: 12, color: colors.muted, textAlign: 'center' }}>
              Đăng nhập để đặt vé, nhận mã QR và xem lại lịch sử đặt vé.
            </AppText>
          </View>

          {mode === 'register' && (
            <View>
              <AppText style={commonStyles.label}>Tên của bạn</AppText>
              <TextInput
                style={commonStyles.input}
                value={name}
                placeholder="Nguyễn Văn A"
                placeholderTextColor={colors.muted}
                onChangeText={setName}
              />
            </View>
          )}

          <View>
            <AppText style={commonStyles.label}>Email</AppText>
            <TextInput
              style={commonStyles.input}
              value={email}
              placeholder="ban@example.com"
              placeholderTextColor={colors.muted}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View>
            <AppText style={commonStyles.label}>Mật khẩu</AppText>
            <TextInput
              style={commonStyles.input}
              value={password}
              placeholder="Tối thiểu 6 ký tự"
              placeholderTextColor={colors.muted}
              onChangeText={setPassword}
              secureTextEntry
              onSubmitEditing={handleSubmit}
            />
          </View>

          {Boolean(error) && <MessageBox error>{error}</MessageBox>}
          {Boolean(notice) && <MessageBox>{notice}</MessageBox>}

          <AppButton
            iconRight="arrow"
            title={mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
            loading={submitting}
            onPress={handleSubmit}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Pressable
              style={{ paddingVertical: 5 }}
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              <AppText style={{ color: colors.amber, fontSize: 12 }}>
                {mode === 'login' ? 'Tạo tài khoản mới' : 'Đã có tài khoản? Đăng nhập'}
              </AppText>
            </Pressable>

            <Pressable style={{ paddingVertical: 5 }} onPress={() => setShowForgot(true)}>
              <AppText style={{ fontSize: 12, color: colors.amber }}>Quên mật khẩu?</AppText>
            </Pressable>
          </View>
        </Content>
      </KeyboardAvoidingView>

      <BottomSheet title="Quên mật khẩu" visible={showForgot} onClose={() => setShowForgot(false)}>
        <ForgotPasswordForm
          initialEmail={email}
          onDone={(resetEmail) => {
            setEmail(resetEmail);
            setMode('login');
            setPassword('');
            setShowForgot(false);
            setError('');
          }}
        />
      </BottomSheet>
    </Screen>
  );
}
