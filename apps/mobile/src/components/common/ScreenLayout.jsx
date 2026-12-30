import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { AppButton } from './AppButton';

// Khung màn hình gốc đảm bảo vùng hiển thị an toàn (SafeArea)
export function Screen({ children, style }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[commonStyles.screen, style]}>
      {children}
    </SafeAreaView>
  );
}

// Thanh tiêu đề trên cùng có nút quay lại và khu vực hành động bên phải
export function Header({ title, subtitle, onBack, right }) {
  return (
    <View style={commonStyles.header}>
      {onBack && (
        <Pressable onPress={onBack} style={commonStyles.iconButton}>
          <AppIcon name="back" />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <AppText style={commonStyles.heading}>{title}</AppText>
        {subtitle && (
          <AppText style={[commonStyles.mutedText, { marginTop: 3 }]}>{subtitle}</AppText>
        )}
      </View>
      {right}
    </View>
  );
}

// Khung nội dung có thể cuộn dọc của màn hình
export function Content({ children, ...props }) {
  return (
    <ScrollView
      contentContainerStyle={commonStyles.content}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      {children}
    </ScrollView>
  );
}

// Hộp hiển thị thông báo hoặc cảnh báo lỗi
export function MessageBox({ children, error = false }) {
  return (
    <View style={[commonStyles.messageBox, error && { borderColor: colors.error }]}>
      <AppText style={{ color: error ? colors.error : colors.muted, lineHeight: 22 }}>
        {children}
      </AppText>
    </View>
  );
}

// Màn hình chờ hiển thị vòng xoay khi đang tải dữ liệu
export function LoadingView() {
  return (
    <View style={commonStyles.centerBox}>
      <ActivityIndicator color={colors.amber} />
      <AppText style={commonStyles.mutedText}>Đang tải…</AppText>
    </View>
  );
}

// Khối thông báo khi danh sách trống kèm nút thao tác tùy chọn
export function EmptyState({ title, description, actionTitle, onAction }) {
  return (
    <View style={commonStyles.centerBox}>
      <View
        style={{
          width: 58,
          height: 58,
          borderRadius: 18,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon name="film" size={26} color={colors.amber} />
      </View>
      <AppText
        style={{
          fontFamily: 'BeVietnamBold',
          fontSize: 22,
          letterSpacing: -0.7,
          textAlign: 'center',
        }}
      >
        {title}
      </AppText>
      <AppText
        style={{
          fontSize: 13,
          color: colors.muted,
          textAlign: 'center',
          lineHeight: 23,
          maxWidth: 290,
        }}
      >
        {description}
      </AppText>
      {actionTitle && <AppButton title={actionTitle} onPress={onAction} />}
    </View>
  );
}
