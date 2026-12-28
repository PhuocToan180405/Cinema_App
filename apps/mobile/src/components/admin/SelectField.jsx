import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { MessageBox } from '../common/ScreenLayout';
import { BottomSheet } from '../common/BottomSheet';
import { MenuItem } from '../common/MenuItem';
import { adminFormStyles } from './AdminFormScreen';

// Ô chọn 1 giá trị trong danh sách (mở BottomSheet khi bấm)
export function SelectField({ label, value, options, onChange, disabled = false, style }) {
  const [open, setOpen] = useState(false);
  const selectedOption = options.find((item) => item.value === value);

  return (
    <View style={[{ marginBottom: 15, flexShrink: 1 }, style]}>
      <AppText style={adminFormStyles.label}>{label}</AppText>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[adminFormStyles.input, commonStyles.row, disabled && { opacity: 0.5 }]}
      >
        <AppText style={{ flex: 1 }}>{selectedOption ? selectedOption.label : 'Chọn…'}</AppText>
        <AppIcon name="down" size={15} color={colors.muted} />
      </Pressable>

      <BottomSheet title={label} visible={open} onClose={() => setOpen(false)}>
        <View style={commonStyles.menuList}>
          {options.map((optionItem, index) => (
            <MenuItem
              key={String(optionItem.value)}
              icon={optionItem.value === value ? 'check' : 'chevron'}
              title={optionItem.label}
              last={index === options.length - 1}
              onPress={() => {
                onChange(optionItem.value);
                setOpen(false);
              }}
            />
          ))}
          {options.length === 0 && <MessageBox>Chưa có lựa chọn nào.</MessageBox>}
        </View>
      </BottomSheet>
    </View>
  );
}
