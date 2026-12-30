import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, commonStyles } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { AppText } from '../common/AppText';
import { Content, Header, Screen } from '../common/ScreenLayout';

// Khung màn hình chung cho các trang thêm/sửa dữ liệu của Admin
export function AdminFormScreen({ title, subtitle, backHref, children }) {
  const router = useRouter();

  return (
    <Screen>
      <Header title={title} subtitle={subtitle} onBack={() => router.replace(backHref)} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Content contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
          {children}
        </Content>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// Ô nhập liệu có nhãn dùng chung cho các form quản trị
export function FormInput({ label, hint, style, ...props }) {
  return (
    <View style={[{ marginBottom: 15, flexShrink: 1 }, style]}>
      <AppText style={adminFormStyles.label}>{label}</AppText>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[
          adminFormStyles.input,
          props.multiline && { minHeight: 96, textAlignVertical: 'top', lineHeight: 23 },
        ]}
        {...props}
      />
      {Boolean(hint) && (
        <AppText style={[commonStyles.mutedText, { marginTop: 6 }]}>{hint}</AppText>
      )}
    </View>
  );
}

// Sắp xếp nhiều ô nhập liệu nằm ngang trên cùng một hàng
export function FormRow({ children }) {
  return <View style={{ flexDirection: 'row', gap: 12 }}>{children}</View>;
}

// Nút gạt bật/tắt kèm nhãn mô tả trong form quản trị
export function SwitchField({ label, value, onChange, disabled = false }) {
  return (
    <View style={[commonStyles.row, { justifyContent: 'space-between', marginBottom: 15 }]}>
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: '#303642', true: '#69502d' }}
        thumbColor={value ? colors.amber : '#96a0b1'}
      />
    </View>
  );
}

// Hook nhỏ để kiểm tra dữ liệu bằng Zod và gửi form lên API
export function useFormSubmit() {
  const { api } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Kiểm tra dữ liệu theo schema Zod và gửi yêu cầu lưu lên API
  async function submit({ path, method = 'POST', body, schema, onSuccess }) {
    setError('');

    let payload = body;
    if (schema) {
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Vui lòng kiểm tra lại thông tin đã nhập.');
        return;
      }
      payload = parsed.data;
    }

    setSubmitting(true);
    try {
      const result = await api(path, { method, body: payload });
      if (onSuccess) {
        onSuccess(result);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return { submitting, error, setError, submit };
}

export const adminFormStyles = StyleSheet.create({
  label: {
    fontSize: 12,
    color: '#c1c7d2',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#343c49',
    backgroundColor: '#171d27',
    borderRadius: 9,
    color: colors.text,
    padding: 13,
    fontSize: 13,
    fontFamily: 'BeVietnam',
    minHeight: 44,
  },
  card: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
});
