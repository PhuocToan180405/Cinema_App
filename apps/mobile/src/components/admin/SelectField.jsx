import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { adminFormStyles } from './AdminFormScreen';

// Chuyển chuỗi tiếng Việt về chữ thường không dấu để tìm kiếm
function normalizeVietnamese(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

// Ô dropdown chuẩn thả thẳng xuống ngay bên dưới ô chọn (tự lật lên nếu gần mép dưới)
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
  const triggerRef = useRef(null);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [anchor, setAnchor] = useState({ x: 20, y: 120, width: 240, height: 46 });

  const selectedOption = options.find((item) => item.value === value);
  const showSearch = searchable ?? options.length > 8;

  const filteredOptions = useMemo(() => {
    const searchKeyword = normalizeVietnamese(query);
    if (!searchKeyword) return options;
    return options.filter(
      (item) =>
        normalizeVietnamese(item.label).includes(searchKeyword) ||
        normalizeVietnamese(item.subtitle).includes(searchKeyword),
    );
  }, [options, query]);

  // Đo vị trí nút chọn và mở danh sách dropdown
  function handleOpen() {
    if (disabled) return;
    if (triggerRef.current?.measureInWindow) {
      triggerRef.current.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          setAnchor({ x, y, width, height });
        }
        setOpen(true);
      });
    } else {
      setOpen(true);
    }
  }

  // Đóng danh sách dropdown và xóa từ khóa đang tìm
  function handleClose() {
    setOpen(false);
    setQuery('');
  }

  const panelWidth = Math.min(screenWidth - 24, Math.max(anchor.width, 210));
  const panelLeft = Math.max(12, Math.min(anchor.x, screenWidth - panelWidth - 12));
  const spaceBelow = screenHeight - (anchor.y + anchor.height) - 24;
  const spaceAbove = anchor.y - 24;
  const openUpward = spaceBelow < 200 && spaceAbove > spaceBelow;
  const panelMaxHeight = Math.max(140, Math.min(300, openUpward ? spaceAbove : spaceBelow));

  const panelPositionStyle = openUpward
    ? {
        left: panelLeft,
        width: panelWidth,
        bottom: screenHeight - anchor.y + 5,
        maxHeight: panelMaxHeight,
      }
    : {
        left: panelLeft,
        width: panelWidth,
        top: anchor.y + anchor.height + 5,
        maxHeight: panelMaxHeight,
      };

  return (
    <View style={[{ marginBottom: 15, flexShrink: 1 }, style]}>
      {Boolean(label) && <AppText style={adminFormStyles.label}>{label}</AppText>}
      <Pressable
        ref={triggerRef}
        disabled={disabled}
        onPress={handleOpen}
        style={[
          adminFormStyles.input,
          commonStyles.row,
          open && { borderColor: colors.amber },
          disabled && { opacity: 0.5 },
        ]}
      >
        <AppText
          numberOfLines={1}
          style={{ flex: 1, color: selectedOption ? colors.text : colors.muted }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </AppText>
        <AppIcon name="down" size={15} color={open ? colors.amber : colors.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={StyleSheet.absoluteFill}>
          <Pressable style={styles.backdrop} onPress={handleClose} />

          <View style={[styles.dropdownPanel, panelPositionStyle]}>
            {showSearch && (
              <View style={styles.searchBox}>
                <AppIcon name="search" size={14} color={colors.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Tìm nhanh…"
                  placeholderTextColor={colors.muted}
                  style={styles.searchInput}
                />
              </View>
            )}

            <ScrollView
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator
            >
              {filteredOptions.map((optionItem, index) => {
                const isSelected = optionItem.value === value;
                const isLast = index === filteredOptions.length - 1;
                return (
                  <Pressable
                    key={String(optionItem.value)}
                    onPress={() => {
                      onChange(optionItem.value);
                      handleClose();
                    }}
                    style={[
                      styles.optionRow,
                      !isLast && styles.optionBorder,
                      isSelected && styles.optionSelected,
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText
                        numberOfLines={2}
                        style={[
                          styles.optionLabel,
                          isSelected && { color: colors.amber, fontFamily: 'BeVietnamSemi' },
                        ]}
                      >
                        {optionItem.label}
                      </AppText>
                      {Boolean(optionItem.subtitle) && (
                        <AppText numberOfLines={1} style={styles.optionSubtitle}>
                          {optionItem.subtitle}
                        </AppText>
                      )}
                    </View>
                    {isSelected && <AppIcon name="check" size={15} color={colors.amber} />}
                  </Pressable>
                );
              })}

              {filteredOptions.length === 0 && (
                <View style={styles.emptyRow}>
                  <AppText style={[commonStyles.mutedText, { fontSize: 12 }]}>
                    {query ? 'Không tìm thấy kết quả phù hợp.' : 'Chưa có lựa chọn nào.'}
                  </AppText>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#00000040',
  },
  dropdownPanel: {
    position: 'absolute',
    backgroundColor: '#161b24',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#364154',
    overflow: 'hidden',
    elevation: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderColor: '#2a3342',
    backgroundColor: '#12161f',
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: 'BeVietnam',
    fontSize: 12.5,
    paddingVertical: 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderColor: '#232a36',
  },
  optionSelected: {
    backgroundColor: '#292116',
  },
  optionLabel: {
    fontSize: 13,
    color: colors.text,
  },
  optionSubtitle: {
    fontSize: 10.5,
    color: colors.muted,
    marginTop: 2,
  },
  emptyRow: {
    padding: 14,
    alignItems: 'center',
  },
});
