import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { FormInput, adminFormStyles } from './AdminFormScreen';

// Ô chọn ngày (YYYY-MM-DD) hoặc giờ (HH:mm) hỗ trợ cả Web và điện thoại
export function DateTimeField({ mode, label, value, onChange, style }) {
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <FormInput
        label={label}
        hint={mode === 'date' ? 'YYYY-MM-DD' : 'HH:mm'}
        value={value}
        onChangeText={onChange}
        maxLength={mode === 'date' ? 10 : 5}
        style={style}
      />
    );
  }

  const parsedDate =
    mode === 'date' ? new Date(value + 'T12:00:00') : new Date('2026-01-01T' + value + ':00');

  return (
    <View style={[{ marginBottom: 15 }, style]}>
      <AppText style={adminFormStyles.label}>{label}</AppText>
      <Pressable style={adminFormStyles.input} onPress={() => setOpen(true)}>
        <AppText>{value}</AppText>
      </Pressable>

      {open && (
        <DateTimePicker
          mode={mode}
          value={Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate}
          is24Hour
          onChange={(event, pickedDate) => {
            if (Platform.OS !== 'ios') {
              setOpen(false);
            }
            if (event.type === 'dismissed' || !pickedDate) {
              return;
            }
            // Thêm số 0 phía trước nếu số có 1 chữ số (VD: 5 -> 05)
            function padTwoDigits(number) {
              return String(number).padStart(2, '0');
            }
            if (mode === 'date') {
              const year = pickedDate.getFullYear();
              const month = padTwoDigits(pickedDate.getMonth() + 1);
              const day = padTwoDigits(pickedDate.getDate());
              onChange(`${year}-${month}-${day}`);
            } else {
              const hours = padTwoDigits(pickedDate.getHours());
              const minutes = padTwoDigits(pickedDate.getMinutes());
              onChange(`${hours}:${minutes}`);
            }
          }}
        />
      )}

      {open && Platform.OS === 'ios' && (
        <AppButton secondary title="Xong" onPress={() => setOpen(false)} />
      )}
    </View>
  );
}
