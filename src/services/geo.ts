import type { ProvinceInfo, RoutePoint } from '../types/logistics.ts';

export const VIETNAM_PROVINCES: ProvinceInfo[] = [
  { code: 'HCM', name: 'TP. Hồ Chí Minh', shortName: 'TP.HCM', lat: 10.7769, lng: 106.7009, region: 'south' },
  { code: 'HAN', name: 'Hà Nội', shortName: 'Hà Nội', lat: 21.0285, lng: 105.8542, region: 'north' },
  { code: 'DAD', name: 'Đà Nẵng', shortName: 'Đà Nẵng', lat: 16.0544, lng: 108.2022, region: 'central' },
  { code: 'HPH', name: 'Hải Phòng', shortName: 'Hải Phòng', lat: 20.8449, lng: 106.6881, region: 'north' },
  { code: 'CTO', name: 'Cần Thơ', shortName: 'Cần Thơ', lat: 10.0452, lng: 105.7469, region: 'south' },
  { code: 'BDG', name: 'Bình Dương', shortName: 'Bình Dương', lat: 11.1667, lng: 106.6667, region: 'south' },
  { code: 'DNI', name: 'Đồng Nai', shortName: 'Đồng Nai', lat: 10.9465, lng: 106.834, region: 'south' },
  { code: 'KHA', name: 'Khánh Hòa (Nha Trang)', shortName: 'Nha Trang', lat: 12.2388, lng: 109.1967, region: 'central' },
  { code: 'HUE', name: 'Thừa Thiên Huế', shortName: 'Huế', lat: 16.4637, lng: 107.5909, region: 'central' },
  { code: 'BNH', name: 'Bắc Ninh', shortName: 'Bắc Ninh', lat: 21.1861, lng: 106.0763, region: 'north' },
  { code: 'NAN', name: 'Nghệ An', shortName: 'Nghệ An', lat: 18.6796, lng: 105.6813, region: 'central' },
  { code: 'VTU', name: 'Bà Rịa - Vũng Tàu', shortName: 'Vũng Tàu', lat: 10.346, lng: 107.0843, region: 'south' },
  { code: 'LDG', name: 'Lâm Đồng (Đà Lạt)', shortName: 'Đà Lạt', lat: 11.9404, lng: 108.4583, region: 'central' },
  { code: 'DLK', name: 'Đắk Lắk', shortName: 'Đắk Lắk', lat: 12.6667, lng: 108.05, region: 'central' },
];

export function findProvince(nameOrCode: string): ProvinceInfo {
  const norm = nameOrCode.trim().toLowerCase();
  const found = VIETNAM_PROVINCES.find(
    (p) =>
      p.code.toLowerCase() === norm ||
      p.name.toLowerCase() === norm ||
      p.shortName.toLowerCase() === norm ||
      p.name.toLowerCase().includes(norm) ||
      norm.includes(p.shortName.toLowerCase()),
  );
  return found ?? VIETNAM_PROVINCES[0];
}

export function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(5, Math.round(R * c * 1.18));
}

export type ShippingZone = 'same_province' | 'same_region' | 'cross_region';

export function getShippingZone(fromProvince: string, toProvince: string): ShippingZone {
  const from = findProvince(fromProvince);
  const to = findProvince(toProvince);
  if (from.code === to.code) return 'same_province';
  if (from.region === to.region) return 'same_region';
  return 'cross_region';
}

const CORRIDOR_WAYPOINTS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'TP. Hồ Chí Minh', lat: 10.7769, lng: 106.7009 },
  { name: 'Bình Thuận (Phan Thiết)', lat: 10.9289, lng: 108.1021 },
  { name: 'Khánh Hòa (Nha Trang)', lat: 12.2388, lng: 109.1967 },
  { name: 'Bình Định (Quy Nhơn)', lat: 13.782, lng: 109.2197 },
  { name: 'Quảng Ngãi', lat: 15.1205, lng: 108.7923 },
  { name: 'Đà Nẵng', lat: 16.0544, lng: 108.2022 },
  { name: 'Thừa Thiên Huế', lat: 16.4637, lng: 107.5909 },
  { name: 'Quảng Bình (Đồng Hới)', lat: 17.4689, lng: 106.6223 },
  { name: 'Nghệ An (Vinh)', lat: 18.6796, lng: 105.6813 },
  { name: 'Thanh Hóa', lat: 19.8067, lng: 105.7852 },
  { name: 'Hà Nội', lat: 21.0285, lng: 105.8542 },
];

export function buildRoutePoints(fromProvince: string, toProvince: string): RoutePoint[] {
  const from = findProvince(fromProvince);
  const to = findProvince(toProvince);

  if (from.code === to.code) {
    return [
      { lat: from.lat, lng: from.lng, label: from.shortName },
      { lat: from.lat + 0.06, lng: from.lng + 0.05, label: `Trung tâm ${from.shortName}` },
    ];
  }

  const minLat = Math.min(from.lat, to.lat);
  const maxLat = Math.max(from.lat, to.lat);
  const latSpan = maxLat - minLat;

  if (latSpan > 2.2) {
    const goingNorth = to.lat > from.lat;
    const intermediate = CORRIDOR_WAYPOINTS.filter(
      (wp) => wp.lat > minLat + 0.4 && wp.lat < maxLat - 0.4,
    );
    const ordered = (goingNorth ? intermediate : [...intermediate].reverse()).map((wp) => ({
      lat: wp.lat,
      lng: wp.lng,
      label: wp.name,
    }));
    return [
      { lat: from.lat, lng: from.lng, label: from.shortName },
      ...ordered,
      { lat: to.lat, lng: to.lng, label: to.shortName },
    ];
  }

  return [
    { lat: from.lat, lng: from.lng, label: from.shortName },
    { lat: to.lat, lng: to.lng, label: to.shortName },
  ];
}

export function interpolateRoute(
  fromProvince: string,
  toProvince: string,
  progressPct: number,
): { lat: number; lng: number; locationLabel: string } {
  const clamped = Math.max(0, Math.min(100, progressPct));
  const points = buildRoutePoints(fromProvince, toProvince);
  if (points.length === 1 || clamped === 0) {
    return { lat: points[0].lat, lng: points[0].lng, locationLabel: points[0].label };
  }
  if (clamped >= 100) {
    const last = points[points.length - 1];
    return { lat: last.lat, lng: last.lng, locationLabel: last.label };
  }

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1].lat - points[i].lat, points[i + 1].lng - points[i].lng);
    segLengths.push(len);
    totalLen += len;
  }

  const targetDist = (clamped / 100) * totalLen;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    if (acc + segLengths[i] >= targetDist || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? (targetDist - acc) / segLengths[i] : 0;
      const a = points[i];
      const b = points[i + 1];
      const lat = Number((a.lat + (b.lat - a.lat) * localT).toFixed(4));
      const lng = Number((a.lng + (b.lng - a.lng) * localT).toFixed(4));
      const locationLabel =
        localT < 0.35
          ? `Gần ${a.label}`
          : localT > 0.65
            ? `Đang tiến vào ${b.label}`
            : `Tuyến ${a.label} → ${b.label}`;
      return { lat, lng, locationLabel };
    }
    acc += segLengths[i];
  }

  return { lat: points[0].lat, lng: points[0].lng, locationLabel: points[0].label };
}
