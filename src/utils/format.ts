import type { DriverStatus, OrderStatus, ServiceType, VehicleStatus } from '../types/logistics';

export function formatVND(amount: number | null | undefined): string {
  const n = Number(amount) || 0;
  return `${Math.round(n).toLocaleString('vi-VN')} ₫`;
}

export function formatCompactVND(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)} tỷ`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)} tr`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return `${amount}₫`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 15) return 'Vừa xong';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return formatDate(iso);
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
    barColor: string;
    stepIndex: number;
    nextStatus?: OrderStatus;
    nextActionLabel?: string;
  }
> = {
  pending: {
    label: 'Chờ lấy hàng',
    shortLabel: 'Chờ lấy',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
    barColor: '#F59E0B',
    stepIndex: 0,
    nextStatus: 'picked_up',
    nextActionLabel: 'Xác nhận đã lấy hàng',
  },
  picked_up: {
    label: 'Đã lấy hàng',
    shortLabel: 'Đã lấy',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
    barColor: '#0EA5E9',
    stepIndex: 1,
    nextStatus: 'in_warehouse',
    nextActionLabel: 'Nhập kho phân loại',
  },
  in_warehouse: {
    label: 'Đang tại kho',
    shortLabel: 'Tại kho',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
    barColor: '#6366F1',
    stepIndex: 2,
    nextStatus: 'in_transit',
    nextActionLabel: 'Xuất kho vận chuyển',
  },
  in_transit: {
    label: 'Đang vận chuyển',
    shortLabel: 'Vận chuyển',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-600',
    barColor: '#2563EB',
    stepIndex: 3,
    nextStatus: 'out_for_delivery',
    nextActionLabel: 'Bắt đầu giao hàng',
  },
  out_for_delivery: {
    label: 'Đang giao hàng',
    shortLabel: 'Đang giao',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    dotClass: 'bg-cyan-500',
    barColor: '#06B6D4',
    stepIndex: 4,
    nextStatus: 'delivered',
    nextActionLabel: 'Xác nhận giao thành công',
  },
  delivered: {
    label: 'Đã giao hàng',
    shortLabel: 'Hoàn tất',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    barColor: '#10B981',
    stepIndex: 5,
  },
  failed: {
    label: 'Giao thất bại',
    shortLabel: 'Thất bại',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    barColor: '#F43F5E',
    stepIndex: -1,
    nextStatus: 'out_for_delivery',
    nextActionLabel: 'Giao lại đơn hàng',
  },
};

export const ORDER_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'pending', label: 'Tiếp nhận' },
  { status: 'picked_up', label: 'Đã lấy hàng' },
  { status: 'in_warehouse', label: 'Tại kho' },
  { status: 'in_transit', label: 'Trung chuyển' },
  { status: 'out_for_delivery', label: 'Đang giao' },
  { status: 'delivered', label: 'Hoàn tất' },
];

export const SERVICE_TYPE_META: Record<
  ServiceType,
  { label: string; badgeClass: string; color: string }
> = {
  standard: {
    label: 'Tiêu chuẩn',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    color: '#64748B',
  },
  express: {
    label: 'Giao nhanh',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#2563EB',
  },
  same_day: {
    label: 'Hỏa tốc',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    color: '#0284C7',
  },
  freight: {
    label: 'Hàng nặng',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    color: '#4F46E5',
  },
};

export const DRIVER_STATUS_META: Record<
  DriverStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  available: {
    label: 'Sẵn sàng',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  on_delivery: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  off_duty: {
    label: 'Nghỉ phép',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const VEHICLE_STATUS_META: Record<
  VehicleStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  available: {
    label: 'Sẵn sàng',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  in_use: {
    label: 'Đang vận hành',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  maintenance: {
    label: 'Đang bảo trì',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
};

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
  // UTF-8 BOM for proper Vietnamese rendering in Microsoft Excel
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
