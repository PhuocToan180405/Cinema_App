import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { MessageBox } from '../common/ScreenLayout';
import { BottomSheet } from '../common/BottomSheet';
import { MenuItem } from '../common/MenuItem';
import { adminFormStyles } from './AdminFormScreen';

function normalizeVietnamese(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

// Ô chọn 1 giá trị trong danh sách (mở BottomSheet khi bấm, tự bật tìm kiếm nếu danh sách dài)
export function SelectField({
  label,
  value,
  options,
  onChange,
  disabled = false,
  searchable,
  placeholder = 'Chọn…',
  style,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selectedOption = options.find((item) => item.value === value);
  const showSearch = searchable ?? options.length > 8;

  const filteredOptions = useMemo(() => {
    const q = normalizeVietnamese(query);
    if (!q) return options;
    return options.filter(
      (item) =>
        normalizeVietnamese(item.label).includes(q) ||
        normalizeVietnamese(item.subtitle).includes(q),
    );
  }, [options, query]);

  function handleClose() {
    setOpen(false);
    setQuery('');
  }

  return (
    <View style={[{ marginBottom: 15, flexShrink: 1 }, style]}>
      {Boolean(label) && <AppText style={adminFormStyles.label}>{label}</AppText>}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[adminFormStyles.input, commonStyles.row, disabled && { opacity: 0.5 }]}
      >
        <AppText
          numberOfLines={1}
          style={{ flex: 1, color: selectedOption ? colors.text : colors.muted }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </AppText>
        <AppIcon name="down" size={15} color={colors.muted} />
      </Pressable>

      <BottomSheet title={label || 'Chọn mục'} visible={open} onClose={handleClose}>
        {showSearch && (
          <View
            style={[
              adminFormStyles.input,
              commonStyles.row,
              { marginBottom: 12, paddingVertical: 8 },
            ]}
          >
            <AppIcon name="search" size={16} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Tìm nhanh…"
              placeholderTextColor={colors.muted}
              style={{
                flex: 1,
                color: colors.text,
                fontFamily: 'BeVietnam',
                fontSize: 13.5,
                paddingVertical: 2,
              }}
            />
          </View>
        )}

        <View style={commonStyles.menuList}>
          {filteredOptions.map((optionItem, index) => (
            <MenuItem
              key={String(optionItem.value)}
              icon={optionItem.value === value ? 'check' : 'chevron'}
              title={optionItem.label}
              subtitle={optionItem.subtitle}
              last={index === filteredOptions.length - 1}
              onPress={() => {
                onChange(optionItem.value);
                handleClose();
              }}
            />
          ))}
          {filteredOptions.length === 0 && (
            <MessageBox>
              {query ? 'Không tìm thấy kết quả phù hợp.' : 'Chưa có lựa chọn nào.'}
            </MessageBox>
          )}
        </View>
      </BottomSheet>
    </View>
  );
}
