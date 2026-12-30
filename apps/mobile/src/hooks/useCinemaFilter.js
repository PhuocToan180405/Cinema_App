import { useMemo, useState } from 'react';

// Lấy danh sách giá trị không trùng nhau và sắp xếp theo tiếng Việt
function getUniqueSortedList(values) {
  const validValues = values.filter(Boolean);
  const uniqueValues = Array.from(new Set(validValues));
  uniqueValues.sort((first, second) => first.localeCompare(second, 'vi'));
  return uniqueValues;
}

// Hook lọc liên hoàn: Tỉnh/Thành phố -> Phường/Xã -> Chi nhánh (chỉ hiện các nơi thực sự có rạp)
export function useCinemaFilter(
  cinemas = [],
  { allowAll = true, initialCinemaId = '', includeAddressInSubtitle = false } = {},
) {
  const normalizedInitialCinemaId = initialCinemaId ? Number(initialCinemaId) : '';
  const [selectedCity, setSelectedCity] = useState(allowAll ? 'ALL' : null);
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [selectedCinemaId, setSelectedCinemaId] = useState(
    allowAll ? 'ALL' : normalizedInitialCinemaId,
  );

  const initialCinema = useMemo(
    () => cinemas.find((cinema) => cinema.id === normalizedInitialCinemaId) || null,
    [cinemas, normalizedInitialCinemaId],
  );

  const availableCities = useMemo(() => {
    const cityNames = cinemas.map((cinema) => cinema.city);
    return getUniqueSortedList(cityNames);
  }, [cinemas]);

  let activeCity = 'ALL';
  if (allowAll) {
    if (selectedCity !== 'ALL' && availableCities.includes(selectedCity)) {
      activeCity = selectedCity;
    }
  } else if (selectedCity !== null) {
    activeCity = selectedCity;
  } else if (initialCinema?.city) {
    activeCity = initialCinema.city;
  } else {
    activeCity = availableCities[0] || '';
  }

  const availableWards = useMemo(() => {
    let cinemasInCity = cinemas;
    if (activeCity && activeCity !== 'ALL') {
      cinemasInCity = cinemas.filter((cinema) => cinema.city === activeCity);
    }
    const wardNames = cinemasInCity.map((cinema) => cinema.ward);
    return getUniqueSortedList(wardNames);
  }, [cinemas, activeCity]);

  let activeWard = 'ALL';
  if (selectedWard !== 'ALL' && availableWards.includes(selectedWard)) {
    activeWard = selectedWard;
  }

  const filteredCinemas = useMemo(
    () =>
      cinemas.filter((cinema) => {
        if (activeCity && activeCity !== 'ALL' && cinema.city !== activeCity) return false;
        if (activeWard !== 'ALL' && cinema.ward !== activeWard) return false;
        return true;
      }),
    [cinemas, activeCity, activeWard],
  );

  const hasSelectedCinema = filteredCinemas.some((cinema) => cinema.id === selectedCinemaId);
  let activeCinemaId = '';
  if (allowAll) {
    if (selectedCinemaId !== 'ALL' && hasSelectedCinema) {
      activeCinemaId = selectedCinemaId;
    } else {
      activeCinemaId = 'ALL';
    }
  } else if (hasSelectedCinema) {
    activeCinemaId = selectedCinemaId;
  } else {
    activeCinemaId = filteredCinemas[0]?.id || '';
  }

  const activeCinema = filteredCinemas.find((cinema) => cinema.id === activeCinemaId) || null;

  const cityOptions = useMemo(() => {
    const options = availableCities.map((cityName) => ({ value: cityName, label: cityName }));
    if (allowAll) {
      return [{ value: 'ALL', label: 'Tất cả tỉnh/thành' }, ...options];
    }
    return options;
  }, [availableCities, allowAll]);

  const wardOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả phường' },
      ...availableWards.map((wardName) => ({ value: wardName, label: wardName })),
    ],
    [availableWards],
  );

  const cinemaOptions = useMemo(() => {
    const options = filteredCinemas.map((cinema) => {
      const addressParts = includeAddressInSubtitle
        ? [cinema.address, cinema.ward, cinema.city]
        : [cinema.ward, cinema.city];

      return {
        value: cinema.id,
        label: cinema.name,
        subtitle: addressParts.filter(Boolean).join(', '),
      };
    });

    if (allowAll) {
      return [{ value: 'ALL', label: 'Tất cả chi nhánh' }, ...options];
    }
    return options;
  }, [filteredCinemas, allowAll, includeAddressInSubtitle]);

  // Đổi tỉnh/thành và đặt lại phường, chi nhánh về mặc định
  function handleCityChange(nextCity) {
    setSelectedCity(nextCity);
    setSelectedWard('ALL');
    setSelectedCinemaId(allowAll ? 'ALL' : '');
  }

  // Đổi phường/xã và đặt lại chi nhánh đang chọn
  function handleWardChange(nextWard) {
    setSelectedWard(nextWard);
    setSelectedCinemaId(allowAll ? 'ALL' : '');
  }

  // Cập nhật chi nhánh rạp đang chọn
  function handleCinemaChange(nextCinemaId) {
    setSelectedCinemaId(nextCinemaId);
  }

  // Đặt lại toàn bộ bộ lọc khu vực và chi nhánh về ban đầu
  function resetLocation() {
    setSelectedCity(allowAll ? 'ALL' : null);
    setSelectedWard('ALL');
    setSelectedCinemaId(allowAll ? 'ALL' : '');
  }

  const hasLocationFilter =
    allowAll && (activeCity !== 'ALL' || activeWard !== 'ALL' || activeCinemaId !== 'ALL');

  return {
    availableCities,
    availableWards,
    filteredCinemas,
    activeCity,
    activeWard,
    activeCinemaId,
    activeCinema,
    cityOptions,
    wardOptions,
    cinemaOptions,
    handleCityChange,
    handleWardChange,
    handleCinemaChange,
    resetLocation,
    hasLocationFilter,
  };
}
