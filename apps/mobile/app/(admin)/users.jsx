import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ROLES } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import {
  Content,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { Chip } from '../../src/components/common/Chip';

const ROLE_LABELS = {
  CUSTOMER: 'Khách hàng',
  STAFF: 'Nhân viên',
  ADMIN: 'Admin',
};

const ROLE_BADGE_COLORS = {
  CUSTOMER: { color: '#9ab0d4', bg: '#212b3d' },
  STAFF: { color: colors.success, bg: '#163029' },
  ADMIN: { color: colors.amber, bg: '#342716' },
};

// Màn hình quản lý danh sách tài khoản, lọc trạng thái và phân quyền
export default function AdminUsersScreen() {
  const router = useRouter();
  const { api, user: currentUser } = useAuth();
  const usersQuery = useFetch('/admin/users', []);

  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'DISABLED'
  const [savingUserId, setSavingUserId] = useState(null);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);

  // Ẩn tài khoản của chính Admin đang đăng nhập khỏi danh sách chỉnh sửa
  const otherUsers = useMemo(
    () => (usersQuery.data || []).filter((account) => account.id !== currentUser?.id),
    [usersQuery.data, currentUser?.id],
  );

  const filteredUsers = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return otherUsers.filter((account) => {
      if (roleFilter !== 'ALL' && !account.roles.includes(roleFilter)) return false;
      if (statusFilter === 'ACTIVE' && !account.isActive) return false;
      if (statusFilter === 'DISABLED' && account.isActive) return false;
      if (keyword) {
        const searchableText = `${account.name} ${account.email}`.toLowerCase();
        if (!searchableText.includes(keyword)) return false;
      }
      return true;
    });
  }, [otherUsers, roleFilter, statusFilter, searchText]);

  // Gửi yêu cầu khóa/mở khóa hoặc đổi vai trò của tài khoản lên server
  async function saveUserChanges(targetUser, isActive, roles) {
    setSavingUserId(targetUser.id);
    setError('');
    try {
      await api('/admin/users/' + targetUser.id, {
        method: 'PATCH',
        body: { isActive, roles },
      });
      setEditingUser(null);
      await usersQuery.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingUserId(null);
    }
  }

  // Bật hoặc tắt một vai trò trong danh sách vai trò đang chỉnh sửa
  function toggleRole(roleCode) {
    if (selectedRoles.includes(roleCode)) {
      setSelectedRoles(selectedRoles.filter((item) => item !== roleCode));
    } else {
      setSelectedRoles([...selectedRoles, roleCode]);
    }
  }

  return (
    <Screen>
      <Header
        title="Tài khoản & phân quyền"
        subtitle="Chạm vào tài khoản để đổi vai trò · gạt nút để khóa/mở"
        onBack={() => router.replace('/(admin)/(tabs)/more')}
      />

      <Content>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color={colors.muted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Tìm theo tên hoặc email..."
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
          />
          {Boolean(searchText) && (
            <Pressable onPress={() => setSearchText('')} style={{ padding: 4 }}>
              <AppIcon name="close" size={14} color={colors.muted} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 7 }}
        >
          {[
            { code: 'ALL', label: `Tất cả (${otherUsers.length})` },
            { code: 'CUSTOMER', label: 'Khách hàng' },
            { code: 'STAFF', label: 'Nhân viên' },
            { code: 'ADMIN', label: 'Admin' },
          ].map((item) => (
            <Chip
              key={item.code}
              active={roleFilter === item.code}
              onPress={() => setRoleFilter(item.code)}
            >
              {item.label}
            </Chip>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 7 }}>
          {[
            { code: 'ALL', label: 'Mọi trạng thái' },
            { code: 'ACTIVE', label: 'Đang hoạt động' },
            { code: 'DISABLED', label: 'Đã khóa' },
          ].map((item) => (
            <Chip
              key={item.code}
              active={statusFilter === item.code}
              onPress={() => setStatusFilter(item.code)}
            >
              {item.label}
            </Chip>
          ))}
        </View>

        {Boolean(error) && !editingUser && <MessageBox error>{error}</MessageBox>}

        {usersQuery.loading && otherUsers.length === 0 ? (
          <LoadingView />
        ) : usersQuery.error ? (
          <MessageBox error>{usersQuery.error}</MessageBox>
        ) : filteredUsers.length === 0 ? (
          <MessageBox>Không tìm thấy tài khoản phù hợp.</MessageBox>
        ) : (
          <View style={styles.listCard}>
            {filteredUsers.map((account, index) => {
              const isLast = index === filteredUsers.length - 1;
              let primaryRole = 'CUSTOMER';
              if (account.roles.includes('ADMIN')) {
                primaryRole = 'ADMIN';
              } else if (account.roles.includes('STAFF')) {
                primaryRole = 'STAFF';
              }
              const badge = ROLE_BADGE_COLORS[primaryRole] || ROLE_BADGE_COLORS.CUSTOMER;
              const roleText = account.roles.map((code) => ROLE_LABELS[code] || code).join(' · ');

              return (
                <View key={account.id} style={[styles.userRow, isLast && { borderBottomWidth: 0 }]}>
                  <Pressable
                    onPress={() => {
                      setEditingUser(account);
                      setSelectedRoles([...account.roles]);
                      setError('');
                    }}
                    style={styles.userMain}
                  >
                    <View style={[styles.avatar, !account.isActive && { opacity: 0.4 }]}>
                      <AppText
                        style={{ fontSize: 13, fontFamily: 'BeVietnamSemi', color: colors.amber }}
                      >
                        {(account.name || '?')[0].toUpperCase()}
                      </AppText>
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                        <AppText
                          numberOfLines={1}
                          style={{
                            fontSize: 13,
                            fontFamily: 'BeVietnamSemi',
                            flexShrink: 1,
                            color: account.isActive ? colors.text : colors.muted,
                          }}
                        >
                          {account.name}
                        </AppText>
                        <AppText
                          numberOfLines={1}
                          style={[
                            styles.roleBadge,
                            { color: badge.color, backgroundColor: badge.bg },
                          ]}
                        >
                          {roleText}
                        </AppText>
                      </View>
                      <AppText
                        numberOfLines={1}
                        ellipsizeMode="middle"
                        style={[commonStyles.mutedText, { fontSize: 11, marginTop: 2 }]}
                      >
                        {account.email}
                      </AppText>
                    </View>
                  </Pressable>

                  <Pressable
                    disabled={Boolean(savingUserId)}
                    onPress={() => saveUserChanges(account, !account.isActive, account.roles)}
                    style={{ padding: 4 }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 20,
                        borderRadius: 20,
                        backgroundColor: account.isActive ? '#69502d' : '#303642',
                        justifyContent: 'center',
                        padding: 3,
                        alignItems: account.isActive ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <View
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          backgroundColor: account.isActive ? colors.amber : '#96a0b1',
                        }}
                      />
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </Content>

      <BottomSheet
        title={editingUser ? `Phân quyền · ${editingUser.name}` : 'Phân quyền'}
        visible={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
      >
        <View style={{ gap: 14 }}>
          {editingUser && <AppText style={commonStyles.mutedText}>{editingUser.email}</AppText>}
          <AppText style={commonStyles.label}>Chọn vai trò cho tài khoản</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ROLES.map((roleCode) => (
              <Chip
                key={roleCode}
                active={selectedRoles.includes(roleCode)}
                onPress={() => toggleRole(roleCode)}
              >
                {ROLE_LABELS[roleCode]}
              </Chip>
            ))}
          </View>

          {Boolean(error) && <MessageBox error>{error}</MessageBox>}

          <AppButton
            title="Lưu thay đổi"
            disabled={selectedRoles.length === 0}
            loading={Boolean(savingUserId)}
            onPress={() => saveUserChanges(editingUser, editingUser.isActive, selectedRoles)}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: 'BeVietnam',
    fontSize: 12.5,
    paddingVertical: 8,
  },
  listCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderBottomWidth: 1,
    borderColor: '#222834',
  },
  userMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2e2519',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleBadge: {
    fontSize: 9.5,
    fontFamily: 'BeVietnamMedium',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
  },
});
