import React, { useState } from 'react';
import { View } from 'react-native';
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
  FormInput,
  SwitchField,
  adminFormStyles,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';

function EventEditor({ eventItem, onSaved, onDeleted }) {
  const { api } = useAuth();
  const formSubmit = useFormSubmit();

  const [title, setTitle] = useState(eventItem.title || '');
  const [description, setDescription] = useState(eventItem.description || '');
  const [imagePath, setImagePath] = useState(eventItem.imagePath || '');
  const [isActive, setIsActive] = useState(eventItem.isActive ?? true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  function handleSave() {
    formSubmit.submit({
      path: eventItem.id ? '/admin/events/' + eventItem.id : '/admin/events',
      method: eventItem.id ? 'PATCH' : 'POST',
      schema: eventSchema,
      body: { title, description, imagePath, isActive },
      onSuccess: onSaved,
    });
  }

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
    <View style={{ gap: 6 }}>
      <FormInput
        label="Tiêu đề sự kiện"
        value={title}
        onChangeText={setTitle}
        placeholder="VD: Thứ 4 vui vẻ đồng giá 65k"
      />
      <FormInput
        label="Mô tả ngắn"
        multiline
        value={description}
        onChangeText={setDescription}
        placeholder="Thông tin chi tiết ưu đãi hoặc sự kiện..."
      />

      <AppText style={commonStyles.label}>Ảnh banner sự kiện</AppText>
      {Boolean(imagePath) && (
        <MoviePoster
          movie={{ posterPath: imagePath }}
          variant="thumbnail"
          style={{ width: '100%', height: 130, borderRadius: 10, marginBottom: 10 }}
        />
      )}
      <AppButton
        secondary
        title="Tải ảnh sự kiện từ máy"
        icon="plus"
        loading={uploading}
        onPress={handlePickImage}
        style={{ marginBottom: 14 }}
      />

      <SwitchField
        label="Hiển thị trên Trang chủ"
        value={isActive}
        onChange={setIsActive}
      />

      {Boolean(formSubmit.error) && <MessageBox error>{formSubmit.error}</MessageBox>}

      <AppButton
        title="Lưu banner sự kiện"
        icon="check"
        loading={formSubmit.submitting}
        disabled={uploading || deleting}
        onPress={handleSave}
      />

      {Boolean(eventItem.id) && (
        <AppButton
          secondary
          title="Xóa sự kiện này"
          loading={deleting}
          disabled={formSubmit.submitting}
          onPress={handleDelete}
          style={{ marginTop: 8 }}
        />
      )}
    </View>
  );
}

export default function AdminEventsScreen() {
  const eventsQuery = useFetch('/admin/events', []);
  const [editingEvent, setEditingEvent] = useState(null);
  const events = eventsQuery.data || [];

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/more"
      title="Banner sự kiện"
      subtitle="Quản lý ảnh sự kiện slide trên Trang chủ"
    >
      <View style={{ gap: 13 }}>
        {eventsQuery.loading && events.length === 0 ? (
          <LoadingView />
        ) : eventsQuery.error ? (
          <MessageBox error>{eventsQuery.error}</MessageBox>
        ) : events.length === 0 ? (
          <MessageBox>Chưa có banner sự kiện nào.</MessageBox>
        ) : (
          events.map((eventItem) => (
            <View key={eventItem.id} style={adminFormStyles.card}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <MoviePoster
                  movie={{ posterPath: eventItem.imagePath }}
                  variant="thumbnail"
                  style={{ width: 84, height: 54, borderRadius: 6 }}
                />
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: 'BeVietnamSemi' }}>{eventItem.title}</AppText>
                  <AppText
                    style={{
                      fontSize: 10,
                      color: eventItem.isActive ? colors.success : colors.muted,
                      marginTop: 4,
                    }}
                  >
                    {eventItem.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                  </AppText>
                </View>
                <AppButton
                  secondary
                  title="Sửa"
                  style={{ minHeight: 36, paddingHorizontal: 14, paddingVertical: 6 }}
                  onPress={() => setEditingEvent(eventItem)}
                />
              </View>
            </View>
          ))
        )}

        <AppButton
          title="Thêm banner sự kiện mới"
          icon="plus"
          onPress={() =>
            setEditingEvent({ title: '', description: '', imagePath: '', isActive: true })
          }
        />
      </View>

      <BottomSheet
        title={editingEvent?.id ? 'Sửa banner sự kiện' : 'Thêm banner sự kiện'}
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
