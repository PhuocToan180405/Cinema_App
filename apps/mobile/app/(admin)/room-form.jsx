import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { roomSchema } from '@cinema/contracts/catalog';
import { useFetch } from '../../src/hooks/useFetch';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import {
  AdminFormScreen,
  FormInput,
  SwitchField,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';
import { SelectField } from '../../src/components/admin/SelectField';

// 3 mẫu phòng chiếu chuẩn
const ROOM_TEMPLATES = [
  { id: 'small', label: 'Phòng nhỏ · 6 hàng × 8 ghế', rowCount: 6, columnCount: 8 },
  { id: 'standard', label: 'Phòng tiêu chuẩn · 8 hàng × 8 ghế', rowCount: 8, columnCount: 8 },
  { id: 'large', label: 'Phòng lớn · 10 hàng × 10 ghế', rowCount: 10, columnCount: 10 },
];

function detectTemplateId(room) {
  if (!room) return 'standard';
  const matched = ROOM_TEMPLATES.find(
    (item) => item.rowCount === room.rowCount && item.columnCount === room.columnCount,
  );
  return matched ? matched.id : 'standard';
}

function RoomEditor({ existingRoom, cinemaId }) {
  const router = useRouter();
  const formSubmit = useFormSubmit();

  const [name, setName] = useState(existingRoom?.name || '');
  const [templateId, setTemplateId] = useState(detectTemplateId(existingRoom));
  const [hasCoupleRow, setHasCoupleRow] = useState(Boolean(existingRoom?.hasCoupleRow));
  const [isActive, setIsActive] = useState(existingRoom ? existingRoom.isActive : true);

  const isLayoutLocked = Boolean(existingRoom?.showtimeCount);
  const selectedTemplate =
    ROOM_TEMPLATES.find((item) => item.id === templateId) || ROOM_TEMPLATES[1];

  function handleSave() {
    const parentCinemaId = existingRoom?.cinemaId || cinemaId;
    formSubmit.submit({
      path: existingRoom
        ? '/admin/auditoriums/' + existingRoom.id
        : '/admin/cinemas/' + parentCinemaId + '/auditoriums',
      method: existingRoom ? 'PATCH' : 'POST',
      schema: roomSchema,
      body: {
        name,
        rowCount: isLayoutLocked ? existingRoom.rowCount : selectedTemplate.rowCount,
        columnCount: isLayoutLocked ? existingRoom.columnCount : selectedTemplate.columnCount,
        hasCoupleRow: isLayoutLocked ? Boolean(existingRoom.hasCoupleRow) : hasCoupleRow,
        isActive,
      },
      onSuccess: () =>
        router.replace({ pathname: '/(admin)/cinema-form', params: { id: parentCinemaId } }),
    });
  }

  return (
    <>
      <FormInput label="Tên phòng" value={name} onChangeText={setName} placeholder="VD: Phòng 04" />

      <SelectField
        label="Loại phòng chiếu"
        value={templateId}
        disabled={isLayoutLocked}
        options={ROOM_TEMPLATES.map((item) => ({ value: item.id, label: item.label }))}
        onChange={setTemplateId}
      />

      <SwitchField
        label="Hàng cuối là ghế đôi (cặp đôi)"
        value={hasCoupleRow}
        onChange={setHasCoupleRow}
        disabled={isLayoutLocked}
      />

      {isLayoutLocked && (
        <MessageBox>Phòng này đã có lịch chiếu nên không thể đổi loại phòng hoặc hàng ghế đôi.</MessageBox>
      )}

      <SwitchField label="Phòng đang hoạt động" value={isActive} onChange={setIsActive} />
      {Boolean(formSubmit.error) && <MessageBox error>{formSubmit.error}</MessageBox>}

      <AppButton
        title="Lưu phòng chiếu"
        icon="check"
        loading={formSubmit.submitting}
        style={{ marginTop: 12 }}
        onPress={handleSave}
      />
    </>
  );
}

export default function RoomFormScreen() {
  const { id, cinemaId } = useLocalSearchParams();
  const roomQuery = useFetch(id ? '/admin/auditoriums/' + id : null);
  const parentCinemaId = roomQuery.data?.cinemaId || cinemaId;

  return (
    <AdminFormScreen
      backHref={
        parentCinemaId
          ? { pathname: '/(admin)/cinema-form', params: { id: parentCinemaId } }
          : '/(admin)/cinemas'
      }
      title={id ? 'Chỉnh sửa phòng' : 'Thêm phòng chiếu'}
      subtitle="Chọn loại phòng & ghế đôi"
    >
      {roomQuery.loading ? (
        <LoadingView />
      ) : roomQuery.error ? (
        <MessageBox error>{roomQuery.error}</MessageBox>
      ) : (
        (!id || roomQuery.data) && (
          <RoomEditor key={id || 'new'} existingRoom={roomQuery.data} cinemaId={cinemaId} />
        )
      )}
    </AdminFormScreen>
  );
}
