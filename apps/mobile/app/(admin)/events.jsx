import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { eventSchema } from '@cinema/contracts/catalog';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import {
  AdminFormScreen,
  SwitchField,
  adminFormStyles,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';

// Biểu mẫu tải ảnh, lưu hoặc xóa một banner sự kiện
function EventEditor({ eventItem, onSaved, onDeleted }) {
  const { api } = useAuth();
  const formSubmit = useFormSubmit();

  const [imagePath, setImagePath] = useState(eventItem.imagePath || '');
  const [isActive, setIsActive] = useState(eventItem.isActive ?? true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Mở thư viện ảnh trên máy và tải ảnh banner lên server/Cloudinary
  async function handlePickImage() {
    if (uploading) return;
    setUploading(true);
    formSubmit.setError('');
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.9,
      });
      if (picked.canceled || !picked.assets?.[0]?.base64) return;

      const uploaded = await api('/admin/posters', {
        method: 'POST',
        body: { base64: picked.assets[0].base64 },
      });
      setImagePath(uploaded.posterPath);
    } catch (err) {
      formSubmit.setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  // Lưu thông tin tạo mới hoặc cập nhật banner sự kiện
  function handleSave() {
    formSubmit.submit({
      path: eventItem.id ? '/admin/events/' + eventItem.id : '/admin/events',
      method: eventItem.id ? 'PATCH' : 'POST',
      schema: eventSchema,
      body: {
        imagePath,
        isActive,
      },
      onSuccess: onSaved,
    });
  }

  // Xóa banner sự kiện hiện tại khỏi hệ thống
  async function handleDelete() {
    if (!eventItem.id || deleting) return;
    setDeleting(true);
    formSubmit.setError('');
    try {
      await api('/admin/events/' + eventItem.id, { method: 'DELETE' });
      onDeleted();
    } catch (err) {
      formSubmit.setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <AppText style={commonStyles.label}>Ảnh banner (tỉ lệ ngang 16:9)</AppText>
      {imagePath ? (
        <MoviePoster
          movie={{ posterPath: imagePath }}
          variant="thumbnail"
          style={styles.previewImage}
        />
      ) : (
        <View style={styles.emptyPreview}>
          <AppText style={commonStyles.mutedText}>Chưa chọn ảnh banner</AppText>
        </View>
      )}

      <AppButton
        secondary
        title={imagePath ? 'Đổi ảnh banner khác' : 'Chọn ảnh banner từ máy'}
        icon="plus"
        loading={uploading}
        onPress={handlePickImage}
        style={{ marginBottom: 4 }}
      />

      <SwitchField label="Hiển thị trên Trang chủ" value={isActive} onChange={setIsActive} />

      {Boolean(formSubmit.error) && <MessageBox error>{formSubmit.error}</MessageBox>}

      <AppButton
        title="Lưu banner"
        icon="check"
        loading={formSubmit.submitting}
        disabled={uploading || deleting}
        onPress={handleSave}
      />

      {Boolean(eventItem.id) && (
        <AppButton
          secondary
          title="Xóa banner này"
          loading={deleting}
          disabled={formSubmit.submitting}
          onPress={handleDelete}
          style={{ marginTop: 4 }}
        />
      )}
    </View>
  );
}

// Màn hình quản lý danh sách banner sự kiện & ưu đãi 16:9
export default function AdminEventsScreen() {
  const eventsQuery = useFetch('/admin/events', []);
  const [editingEvent, setEditingEvent] = useState(null);
  const events = eventsQuery.data || [];

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/more"
      title="Banner sự kiện"
      subtitle="Quản lý ảnh banner trình chiếu trên Trang chủ"
    >
      <View style={{ gap: 14 }}>
        {eventsQuery.loading && events.length === 0 ? (
          <LoadingView />
        ) : eventsQuery.error ? (
          <MessageBox error>{eventsQuery.error}</MessageBox>
        ) : events.length === 0 ? (
          <MessageBox>Chưa có banner nào. Nhấn nút bên dưới để thêm ảnh banner mới.</MessageBox>
        ) : (
          events.map((eventItem, index) => (
            <View key={eventItem.id} style={styles.bannerCard}>
              <MoviePoster
                movie={{ posterPath: eventItem.imagePath }}
                variant="thumbnail"
                style={styles.cardImage}
              />
              <View style={styles.cardFooter}>
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 13 }}>
                    Banner #{index + 1}
                  </AppText>
                  <AppText
                    style={{
                      fontSize: 11,
                      color: eventItem.isActive ? colors.success : colors.muted,
                      marginTop: 2,
                    }}
                  >
                    {eventItem.isActive ? 'Đang hiển thị trên Trang chủ' : 'Đang ẩn'}
                  </AppText>
                </View>
                <AppButton
                  secondary
                  title="Sửa"
                  style={{ minHeight: 36, paddingHorizontal: 16, paddingVertical: 6 }}
                  onPress={() => setEditingEvent(eventItem)}
                />
              </View>
            </View>
          ))
        )}

        <AppButton
          title="Thêm banner mới"
          icon="plus"
          onPress={() => setEditingEvent({ imagePath: '', isActive: true })}
        />
      </View>

      <BottomSheet
        title={editingEvent?.id ? 'Chỉnh sửa banner' : 'Thêm banner mới'}
        visible={Boolean(editingEvent)}
        onClose={() => setEditingEvent(null)}
      >
        {editingEvent && (
          <EventEditor
            key={editingEvent.id || 'new'}
            eventItem={editingEvent}
            onSaved={() => {
              setEditingEvent(null);
              eventsQuery.reload();
            }}
            onDeleted={() => {
              setEditingEvent(null);
              eventsQuery.reload();
            }}
          />
        )}
      </BottomSheet>
    </AdminFormScreen>
  );
}

const styles = StyleSheet.create({
  bannerCard: {
    ...adminFormStyles.card,
    padding: 0,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  previewImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    marginBottom: 4,
  },
  emptyPreview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
