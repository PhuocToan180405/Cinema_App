import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { colors, commonStyles } from '../src/theme/colors';
import { AppText } from '../src/components/common/AppText';
import { AppButton } from '../src/components/common/AppButton';
import { Content, Header, MessageBox, Screen } from '../src/components/common/ScreenLayout';
import { BottomSheet } from '../src/components/common/BottomSheet';
import { ForgotPasswordForm } from '../src/components/account/ForgotPasswordForm';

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
  const [activeSheet, setActiveSheet] = useState('');

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      const credentials = {
        email: email.trim(),
        password,
        ...(mode === 'register' ? { name: name.trim() } : {}),
      };

      const result = await signIn(mode, credentials);
      setPassword('');

      if (result.user.requiresEmailVerification) {
        router.replace('/verify-email');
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
              Đăng nhập để đặt vé, nhận mã QR và lưu phim yêu thích.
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

            <Pressable style={{ paddingVertical: 5 }} onPress={() => setActiveSheet('forgot')}>
              <AppText style={{ fontSize: 12, color: colors.amber }}>Quên mật khẩu?</AppText>
            </Pressable>
          </View>

          <View style={[commonStyles.divider, { marginVertical: 6 }]} />

          <AppButton
            secondary
            title="Điền nhanh tài khoản mẫu"
            onPress={() => {
              setMode('login');
              setEmail('customer@cinema.test');
              setActiveSheet('sample');
            }}
          />
        </Content>
      </KeyboardAvoidingView>

      <BottomSheet
        title={activeSheet === 'forgot' ? 'Quên mật khẩu' : 'Tài khoản mẫu để demo'}
        visible={Boolean(activeSheet)}
        onClose={() => setActiveSheet('')}
      >
        {activeSheet === 'forgot' ? (
          <ForgotPasswordForm
            initialEmail={email}
            onDone={(resetEmail) => {
              setEmail(resetEmail);
              setMode('login');
              setPassword('');
              setActiveSheet('');
              setError('');
            }}
          />
        ) : (
          <View style={{ gap: 10 }}>
            <MessageBox>
              Khách hàng: customer@cinema.test{'\n'}
              Nhân viên kiểm vé: staff@cinema.test{'\n'}
              Quản trị viên: admin@cinema.test
            </MessageBox>
            <AppButton
              secondary
              title="Dùng tài khoản Nhân viên"
              onPress={() => {
                setEmail('staff@cinema.test');
                setActiveSheet('');
              }}
            />
            <AppButton
              secondary
              title="Dùng tài khoản Admin"
              onPress={() => {
                setEmail('admin@cinema.test');
                setActiveSheet('');
              }}
            />
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}
