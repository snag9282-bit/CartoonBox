import { useMemo } from 'react';
import { Printer, Phone, MapPin, ShieldCheck, AlertTriangle, Truck } from 'lucide-react';
import type { Order } from '../../types/logistics';
import { formatDateTime, formatVND, SERVICE_TYPE_META } from '../../utils/format';
import { Modal } from './Modal';

function BarcodeSvg({ value }: { value: string }) {
  const bars = useMemo(() => {
    const out: Array<{ x: number; w: number }> = [];
    let x = 2;
    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i);
      const pattern = [
        ((code >> 0) & 1) ? 2.5 : 1.2,
        ((code >> 1) & 1) ? 1.5 : 1.0,
        ((code >> 2) & 1) ? 3.0 : 1.3,
        ((code >> 3) & 1) ? 1.4 : 2.1,
      ];
      for (let j = 0; j < pattern.length; j++) {
        if (j % 2 === 0) out.push({ x, w: pattern[j] });
        x += pattern[j] + 0.8;
      }
    }
    return { out, width: x + 2 };
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${bars.width} 44`}
      className="h-11 w-full max-w-full sm:max-w-[230px]"
      preserveAspectRatio="none"
      aria-label={`Barcode ${value}`}
    >
      {bars.out.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={44} fill="#0F172A" />
      ))}
    </svg>
  );
}

function QrPatternSvg({ value }: { value: string }) {
  const cells = useMemo(() => {
    const size = 15;
    const grid: Array<{ r: number; c: number }> = [];
    let seed = 0;
    for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) >>> 0;

    const isFinder = (r: number, c: number) =>
      (r < 5 && c < 5) || (r < 5 && c >= size - 5) || (r >= size - 5 && c < 5);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFinder(r, c)) {
          const lr = r >= size - 5 ? r - (size - 5) : r;
          const lc = c >= size - 5 ? c - (size - 5) : c;
          if (lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2)) {
            grid.push({ r, c });
          }
        } else {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          if (seed % 2 === 0) grid.push({ r, c });
        }
      }
    }
    return { grid, size };
  }, [value]);

  return (
    <svg viewBox={`0 0 ${cells.size} ${cells.size}`} className="h-20 w-20 border border-slate-200 p-1 rounded-lg bg-white">
      {cells.grid.map((cell, i) => (
        <rect key={i} x={cell.c} y={cell.r} width={0.92} height={0.92} fill="#0F172A" />
      ))}
    </svg>
  );
}

export function WaybillPrintModal({
  order,
  open,
  onClose,
}: {
  order: Order | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!order) return null;

  const serviceLabel = SERVICE_TYPE_META[order.service_type]?.label ?? order.service_type;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Phiếu vận đơn điện tử"
      subtitle={`Mã vận đơn: ${order.tracking_code}`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            In phiếu vận đơn
          </button>
        </>
      }
    >
      <div
        id="waybill-print-area"
        className="rounded-xl border-2 border-slate-800 bg-white p-4 sm:p-5 text-slate-900"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-brand-700 leading-none">
                SWIFTLOGIX VN
              </p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                Hotline: 1900 6868 • swiftlogix.vn
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start sm:items-end">
            <BarcodeSvg value={order.tracking_code} />
            <p className="font-mono text-sm font-bold tracking-wider text-slate-900 mt-0.5">
              {order.tracking_code}
            </p>
          </div>
        </div>

        {/* Service & Route */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 text-center">
          <div className="py-2 px-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Gói dịch vụ</p>
            <p className="text-sm font-extrabold text-brand-700 mt-0.5">{serviceLabel}</p>
          </div>
          <div className="py-2 px-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Tuyến vận chuyển</p>
            <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
              {order.sender_province.split('(')[0].trim()} → {order.receiver_province.split('(')[0].trim()}
            </p>
          </div>
          <div className="py-2 px-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Khối lượng tính cước</p>
            <p className="text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {order.chargeable_weight_kg} kg
            </p>
          </div>
        </div>

        {/* Sender / Receiver */}
        <div className="grid grid-cols-1 sm:grid-cols-2 border-b-2 border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-300">
          <div className="p-3">
            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
              Từ (Người gửi)
            </span>
            <p className="text-sm font-bold text-slate-900 mt-1.5">{order.sender_name}</p>
            <p className="text-xs text-slate-700 flex items-center gap-1 mt-0.5">
              <Phone className="h-3 w-3 text-slate-400" /> {order.sender_phone}
            </p>
            <p className="text-xs text-slate-600 flex items-start gap-1 mt-1 leading-relaxed">
              <MapPin className="h-3 w-3 text-slate-400 shrink-0 mt-0.5" />
              <span>{order.sender_address}, {order.sender_province}</span>
            </p>
          </div>
          <div className="p-3 bg-brand-50/40">
            <span className="inline-block rounded bg-brand-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
              Đến (Người nhận)
            </span>
            <p className="text-sm font-bold text-slate-900 mt-1.5">{order.receiver_name}</p>
            <p className="text-xs font-bold text-brand-700 flex items-center gap-1 mt-0.5">
              <Phone className="h-3 w-3" /> {order.receiver_phone}
            </p>
            <p className="text-xs text-slate-700 flex items-start gap-1 mt-1 leading-relaxed">
              <MapPin className="h-3 w-3 text-brand-600 shrink-0 mt-0.5" />
              <span>{order.receiver_address}, {order.receiver_province}</span>
            </p>
          </div>
        </div>

        {/* Content & COD */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-slate-300 divide-y sm:divide-y-0 sm:divide-x divide-slate-300">
          <div className="sm:col-span-2 p-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Nội dung hàng hóa</p>
            <p className="text-sm font-bold text-slate-900 mt-1">{order.item_name}</p>
            <div className="flex flex-wrap gap-2 mt-2 text-[11px]">
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium">
                Loại: {order.category}
              </span>
              {order.length_cm > 0 && (
                <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium">
                  KT: {order.length_cm}×{order.width_cm}×{order.height_cm} cm
                </span>
              )}
              {order.fragile === 1 && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                  <AlertTriangle className="h-3 w-3" /> HÀNG DỄ VỠ
                </span>
              )}
              {order.declared_value > 1_000_000 && (
                <span className="inline-flex items-center gap-1 rounded border border-brand-200 bg-brand-50 px-2 py-0.5 font-bold text-brand-700">
                  <ShieldCheck className="h-3 w-3" /> Có bảo hiểm
                </span>
              )}
            </div>
            {order.notes && (
              <p className="text-xs text-slate-600 mt-2 italic">Ghi chú: {order.notes}</p>
            )}
          </div>
          <div className="p-3 flex flex-col items-center justify-center bg-slate-50">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">
              Tiền thu hộ (COD)
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {order.cod_amount > 0 ? formatVND(order.cod_amount) : '0 ₫'}
            </p>
            <p className="text-[11px] font-semibold text-brand-700 mt-1.5">
              Cước ({order.payer === 'sender' ? 'Người gửi trả' : 'Người nhận trả'}): {formatVND(order.total_fee)}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 items-center">
          <div className="flex items-center gap-3">
            <QrPatternSvg value={order.tracking_code} />
            <div className="text-[10px] text-slate-500 leading-relaxed">
              <p className="font-bold text-slate-700">Quét tra cứu hành trình</p>
              <p>Ngày tạo: {formatDateTime(order.created_at)}</p>
              <p>Dự kiến giao: {order.estimated_delivery ? formatDateTime(order.estimated_delivery).split(' ')[1] : '—'}</p>
            </div>
          </div>
          <div className="sm:col-span-2 grid grid-cols-2 gap-3 text-center">
            <div className="border border-dashed border-slate-300 rounded-lg p-2 min-h-[76px] flex flex-col justify-between">
              <p className="text-[10px] font-bold uppercase text-slate-500">Chữ ký người gửi</p>
              <p className="text-[10px] text-slate-400">(Ký & ghi rõ họ tên)</p>
            </div>
            <div className="border border-dashed border-slate-300 rounded-lg p-2 min-h-[76px] flex flex-col justify-between">
              <p className="text-[10px] font-bold uppercase text-slate-500">Chữ ký người nhận</p>
              <p className="text-[10px] text-slate-400">(Xác nhận nguyên vẹn)</p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
