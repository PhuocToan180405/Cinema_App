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

// Cấu hình phòng chiếu chuẩn duy nhất (8 hàng × 8 ghế)
const STANDARD_ROOM_ROWS = 8;
const STANDARD_ROOM_COLUMNS = 8;

// Biểu mẫu tạo hoặc chỉnh sửa cấu hình phòng chiếu và sơ đồ ghế
function RoomEditor({ existingRoom, cinemaId }) {
  const router = useRouter();
  const formSubmit = useFormSubmit();

  const [name, setName] = useState(existingRoom?.name || '');
  const [hasCoupleRow, setHasCoupleRow] = useState(Boolean(existingRoom?.hasCoupleRow));
  const [isActive, setIsActive] = useState(existingRoom ? existingRoom.isActive : true);

  const isLayoutLocked = Boolean(existingRoom?.showtimeCount);

  // Lưu thông tin phòng chiếu và sinh sơ đồ ghế tương ứng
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
        rowCount: existingRoom ? existingRoom.rowCount : STANDARD_ROOM_ROWS,
        columnCount: existingRoom ? existingRoom.columnCount : STANDARD_ROOM_COLUMNS,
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

      <SwitchField
        label="Hàng cuối là ghế đôi (cặp đôi)"
        value={hasCoupleRow}
        onChange={setHasCoupleRow}
        disabled={isLayoutLocked}
      />

      {isLayoutLocked && (
        <MessageBox>Phòng này đã có lịch chiếu nên không thể đổi cấu hình hàng ghế đôi.</MessageBox>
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

// Màn hình thêm mới hoặc sửa thông tin phòng chiếu trong một chi nhánh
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
      subtitle="Phòng tiêu chuẩn · 8 hàng × 8 ghế"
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
