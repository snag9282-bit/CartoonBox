import { useEffect, useMemo, useState } from 'react';
import {
  Radio,
  RefreshCw,
  Pause,
  Play,
  MapPin,
  Phone,
  Truck,
  Clock,
  CheckCircle2,
  Printer,
  Navigation,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import type { Order, OrderStatus } from '../types/logistics';
import { formatDateTime, ORDER_STATUS_META, ORDER_STEPS } from '../utils/format';
import { StatusBadge, ServiceBadge } from '../components/common/StatusBadge';
import { VietnamTrackingMap } from '../components/map/VietnamTrackingMap';

export function TrackingPage({
  onPrintOrder,
  onToast,
  focusOrderId,
  onClearFocus,
}: {
  onPrintOrder: (order: Order) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  focusOrderId?: number | null;
  onClearFocus?: () => void;
}) {
  const {
    orders: allOrders,
    warehouses,
    simulationEnabled,
    setSimulationEnabled,
    stepSimulationOnce,
    updateOrder,
  } = useLogistics();

  const activeOrders = useMemo(
    () =>
      allOrders
        .filter((o) => o.status !== 'delivered' && o.status !== 'failed')
        .sort((a, b) => {
          const rank: Record<string, number> = {
            out_for_delivery: 1,
            in_transit: 2,
            in_warehouse: 3,
            picked_up: 4,
            pending: 5,
          };
          return (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
        }),
    [allOrders],
  );

  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checkInLoc, setCheckInLoc] = useState('');
  const [checkInNote, setCheckInNote] = useState('');

  useEffect(() => {
    if (focusOrderId) {
      setSelectedId(focusOrderId);
      onClearFocus?.();
    } else if (selectedId === null && activeOrders.length > 0) {
      setSelectedId(activeOrders[0].id);
    }
  }, [focusOrderId, onClearFocus, activeOrders, selectedId]);

  const filtered = activeOrders.filter((o) =>
    statusFilter === 'all' ? true : o.status === statusFilter,
  );
  const selected = activeOrders.find((o) => o.id === selectedId) ?? filtered[0] ?? null;

  const handleQuickCheckIn = (nextStatus?: OrderStatus) => {
    if (!selected) return;
    const updated = updateOrder(selected.id, {
      status: nextStatus ?? selected.status,
      location: checkInLoc.trim() || undefined,
      event_note:
        checkInNote.trim() ||
        (nextStatus
          ? `Cập nhật trực tiếp từ màn hình theo dõi: ${ORDER_STATUS_META[nextStatus].label}`
          : 'Điểm danh vị trí vận đơn'),
    });
    setCheckInLoc('');
    setCheckInNote('');
    onToast('success', 'Đã cập nhật hành trình', updated.tracking_code);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Control Bar */}
      <div className="card p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
              simulationEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${simulationEnabled ? 'animate-pulse' : ''}`} />
            {simulationEnabled ? 'Đang mô phỏng GPS' : 'Đã tạm dừng GPS'}
          </span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'all', label: `Tất cả (${activeOrders.length})` },
              { id: 'in_transit', label: 'Đang vận chuyển' },
              { id: 'out_for_delivery', label: 'Đang giao' },
              { id: 'in_warehouse', label: 'Tại kho' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  statusFilter === f.id
                    ? 'bg-brand-700 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSimulationEnabled(!simulationEnabled);
              onToast(
                'info',
                !simulationEnabled ? 'Đã bật mô phỏng GPS trực tiếp' : 'Đã tạm dừng mô phỏng GPS',
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all ${
              simulationEnabled
                ? 'bg-brand-50 text-brand-700 border-brand-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {simulationEnabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {simulationEnabled ? 'Tạm dừng GPS' : 'Bật GPS Live'}
          </button>
          <button
            type="button"
            onClick={() => {
              const count = stepSimulationOnce();
              onToast('success', 'Đã cập nhật tọa độ mới', `${count} phương tiện vừa di chuyển.`);
            }}
            className="btn-primary py-2 px-3.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Cập nhật vị trí ngay
          </button>
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Map */}
        <div className="xl:col-span-7 h-[380px] sm:h-[460px] xl:h-[620px]">
          <VietnamTrackingMap
            orders={filtered}
            warehouses={warehouses}
            selectedOrderId={selected?.id ?? null}
            onSelectOrder={(o) => setSelectedId(o.id)}
          />
        </div>

        {/* Right Panel */}
        <div className="xl:col-span-5 flex flex-col gap-4 xl:max-h-[620px]">
          <div className="card p-3 max-h-[230px] overflow-y-auto space-y-2 shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5">
              Vận đơn đang chạy ({filtered.length})
            </p>
            {filtered.map((o) => {
              const active = selected?.id === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedId(o.id)}
                  className={`w-full rounded-xl p-3 text-left border transition-all ${
                    active
                      ? 'bg-brand-50 border-brand-400 shadow-sm'
                      : 'bg-white border-slate-100 hover:border-brand-200 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-700">{o.tracking_code}</span>
                    <StatusBadge status={o.status} short />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mt-1">
                    <span className="truncate">
                      {o.sender_province.split('(')[0].trim()} → {o.receiver_province.split('(')[0].trim()}
                    </span>
                    <span className="font-bold text-slate-800 tabular-nums shrink-0 ml-2">
                      {Math.round(o.progress_pct)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 mt-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-700"
                      style={{ width: `${Math.min(100, o.progress_pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="card p-4 flex-1 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-brand-700">
                      {selected.tracking_code}
                    </span>
                    <ServiceBadge service={selected.service_type} />
                  </div>
                  <p className="text-xs font-semibold text-slate-800 mt-1">{selected.item_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPrintOrder(selected)}
                  className="btn-secondary py-1.5 px-2.5 text-xs shrink-0"
                >
                  <Printer className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-brand-50/70 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-brand-600 flex items-center gap-1">
                    <Navigation className="h-3 w-3" /> Tọa độ GPS
                  </p>
                  <p className="font-mono font-bold text-brand-900 mt-1">
                    {selected.current_lat.toFixed(4)}, {selected.current_lng.toFixed(4)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                    <Truck className="h-3 w-3" /> Tài xế &amp; Xe
                  </p>
                  <p className="font-bold text-slate-800 mt-1 truncate">
                    {selected.driver_name || 'Chưa gán'}
                  </p>
                  {selected.vehicle_plate && (
                    <p className="text-[10px] text-slate-500 font-mono">{selected.vehicle_plate}</p>
                  )}
                </div>
              </div>

              <div className="text-xs space-y-1">
                <p className="flex items-center gap-1.5 text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                  <span><strong>Vị trí:</strong> {selected.current_location}</span>
                </p>
                <p className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>Người nhận: {selected.receiver_name} ({selected.receiver_phone})</span>
                </p>
                <p className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>Cập nhật: {formatDateTime(selected.updated_at)}</span>
                </p>
              </div>

              <div className="grid grid-cols-6 gap-1">
                {ORDER_STEPS.map((st, idx) => {
                  const cur = ORDER_STATUS_META[selected.status]?.stepIndex ?? 0;
                  return (
                    <div key={st.status} className="text-center">
                      <div className={`h-1.5 rounded-full ${cur >= idx ? 'bg-brand-600' : 'bg-slate-200'}`} />
                      <span className="text-[9px] text-slate-500 font-medium">{st.label.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                <p className="text-[11px] font-bold text-slate-700">Check-in / Cập nhật nhanh</p>
                <input
                  value={checkInLoc}
                  onChange={(e) => setCheckInLoc(e.target.value)}
                  placeholder="Vị trí mới (tùy chọn)"
                  className="input-field py-1.5 text-xs"
                />
                <input
                  value={checkInNote}
                  onChange={(e) => setCheckInNote(e.target.value)}
                  placeholder="Ghi chú hành trình..."
                  className="input-field py-1.5 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => handleQuickCheckIn()} className="btn-secondary py-1.5 px-3 text-xs flex-1">
                    Lưu Check-in
                  </button>
                  {ORDER_STATUS_META[selected.status]?.nextStatus && (
                    <button
                      type="button"
                      onClick={() => handleQuickCheckIn(ORDER_STATUS_META[selected.status].nextStatus)}
                      className="btn-primary py-1.5 px-3 text-xs flex-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {ORDER_STATUS_META[selected.status].nextStatus === 'delivered'
                        ? 'Hoàn tất giao'
                        : 'Bước tiếp'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
