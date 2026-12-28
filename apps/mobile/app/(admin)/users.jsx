import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ROLES } from '@cinema/contracts';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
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
  STAFF: 'Nhân viên kiểm vé',
  ADMIN: 'Quản trị viên',
};

export default function AdminUsersScreen() {
  const router = useRouter();
  const { api, user: currentUser } = useAuth();
  const usersQuery = useFetch('/admin/users', []);

  const [savingUserId, setSavingUserId] = useState(null);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);

  const users = usersQuery.data || [];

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
        subtitle="3 vai trò: Khách hàng, Nhân viên, Admin"
        onBack={() => router.replace('/(admin)/(tabs)/more')}
      />

      <Content>
        {Boolean(error) && !editingUser && <MessageBox error>{error}</MessageBox>}

        {usersQuery.loading && users.length === 0 ? (
          <LoadingView />
        ) : usersQuery.error ? (
          <MessageBox error>{usersQuery.error}</MessageBox>
        ) : (
          users.map((account) => {
            const isSelf = account.id === currentUser?.id;
            const roleText = account.roles
              .map((roleCode) => ROLE_LABELS[roleCode] || roleCode)
              .join(' · ');

            return (
              <View
                key={account.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 13,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 10,
                  backgroundColor: colors.surface,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: '#2e2519',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <AppText style={{ fontFamily: 'BeVietnamSemi', color: colors.amber }}>
                    {account.name[0]}
                  </AppText>
                </View>

                <View style={{ flex: 1 }}>
                  <AppText style={{ fontSize: 13, fontFamily: 'BeVietnamBold' }}>
                    {account.name}
                  </AppText>
                  <AppText style={[commonStyles.mutedText, { marginTop: 2 }]}>
                    {account.email}
                  </AppText>
                  <AppText style={{ fontSize: 11, color: colors.amber, marginTop: 3 }}>
                    {roleText}
                  </AppText>

                  <Pressable
                    disabled={isSelf}
                    onPress={() => {
                      setEditingUser(account);
                      setSelectedRoles([...account.roles]);
                      setError('');
                    }}
                    style={{ paddingVertical: 6 }}
                  >
                    <AppText style={{ fontSize: 11, color: isSelf ? colors.muted : colors.amber }}>
                      {isSelf ? 'Tài khoản của bạn' : 'Chỉnh vai trò →'}
                    </AppText>
                  </Pressable>
                </View>

                <Pressable
                  disabled={Boolean(savingUserId) || isSelf}
                  onPress={() => saveUserChanges(account, !account.isActive, account.roles)}
                  style={{ opacity: isSelf ? 0.45 : 1, padding: 6 }}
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
          })
        )}
      </Content>

      <BottomSheet
        title={editingUser ? `Phân quyền · ${editingUser.name}` : 'Phân quyền'}
        visible={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
      >
        <View style={{ gap: 14 }}>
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
