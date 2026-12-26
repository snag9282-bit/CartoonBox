import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Eye,
  Printer,
  Trash2,
  MapPin,
  Phone,
  ArrowRight,
  Clock,
  Truck,
  UserCheck,
  Warehouse as WarehouseIcon,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import type { Order, OrderStatus, PageId } from '../types/logistics';
import {
  exportToCsv,
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
  ORDER_STEPS,
  SERVICE_TYPE_META,
} from '../utils/format';
import { StatusBadge, ServiceBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const STATUS_TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ lấy' },
  { id: 'picked_up', label: 'Đã lấy' },
  { id: 'in_warehouse', label: 'Tại kho' },
  { id: 'in_transit', label: 'Vận chuyển' },
  { id: 'out_for_delivery', label: 'Đang giao' },
  { id: 'delivered', label: 'Hoàn tất' },
  { id: 'failed', label: 'Thất bại' },
];

export function OrdersPage({
  onNavigate,
  onPrintOrder,
  onToast,
  initialSelectedOrderId,
  onClearInitialOrder,
}: {
  onNavigate: (page: PageId) => void;
  onPrintOrder: (order: Order) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  initialSelectedOrderId?: number | null;
  onClearInitialOrder?: () => void;
}) {
  const { orders, drivers, vehicles, warehouses, updateOrder, deleteOrder } = useLogistics();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);

  const [updStatus, setUpdStatus] = useState<OrderStatus>('pending');
  const [updDriverId, setUpdDriverId] = useState('');
  const [updVehicleId, setUpdVehicleId] = useState('');
  const [updWarehouseId, setUpdWarehouseId] = useState('');
  const [updLocation, setUpdLocation] = useState('');
  const [updNote, setUpdNote] = useState('');

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) ?? null : null),
    [orders, selectedOrderId],
  );

  const openDetail = (order: Order) => {
    setSelectedOrderId(order.id);
    setUpdStatus(order.status);
    setUpdDriverId(order.driver_id ? String(order.driver_id) : '');
    setUpdVehicleId(order.vehicle_id ? String(order.vehicle_id) : '');
    setUpdWarehouseId(order.warehouse_id ? String(order.warehouse_id) : '');
    setUpdLocation(order.current_location || '');
    setUpdNote('');
  };

  useEffect(() => {
    if (initialSelectedOrderId) {
      const target = orders.find((o) => o.id === initialSelectedOrderId);
      if (target) openDetail(target);
      onClearInitialOrder?.();
    }
  }, [initialSelectedOrderId, orders, onClearInitialOrder]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (serviceFilter !== 'all' && o.service_type !== serviceFilter) return false;
        if (warehouseFilter !== 'all' && String(o.warehouse_id) !== warehouseFilter) return false;
        if (q) {
          const hay = [
            o.tracking_code,
            o.sender_name,
            o.receiver_name,
            o.sender_phone,
            o.receiver_phone,
            o.item_name,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [orders, search, statusFilter, serviceFilter, warehouseFilter]);

  const getCount = (st: string) =>
    st === 'all' ? orders.length : orders.filter((o) => o.status === st).length;

  const handleSaveUpdate = (overrideStatus?: OrderStatus) => {
    if (!selectedOrder) return;
    try {
      const nextSt = overrideStatus ?? updStatus;
      const updated = updateOrder(selectedOrder.id, {
        status: nextSt,
        driver_id: updDriverId ? Number(updDriverId) : null,
        vehicle_id: updVehicleId ? Number(updVehicleId) : null,
        warehouse_id: updWarehouseId ? Number(updWarehouseId) : null,
        location: overrideStatus ? undefined : updLocation || undefined,
        event_note: overrideStatus
          ? `Chuyển trạng thái nhanh sang "${ORDER_STATUS_META[overrideStatus].label}".`
          : updNote || undefined,
      });
      setUpdStatus(updated.status);
      setUpdLocation(updated.current_location);
      setUpdNote('');
      onToast('success', 'Đã cập nhật đơn hàng', `${updated.tracking_code} • ${ORDER_STATUS_META[updated.status].label}`);
    } catch (err) {
      onToast('error', 'Cập nhật thất bại', (err as Error).message);
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteOrder(deleteTarget.id);
    onToast('success', 'Đã xóa đơn hàng', deleteTarget.tracking_code);
    if (selectedOrderId === deleteTarget.id) setSelectedOrderId(null);
    setDeleteTarget(null);
  };

  const handleExport = () => {
    exportToCsv(
      `don-hang-swiftlogix-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Mã vận đơn', 'Trạng thái', 'Dịch vụ', 'Người gửi', 'SĐT gửi', 'Tỉnh gửi',
        'Người nhận', 'SĐT nhận', 'Tỉnh nhận', 'Hàng hóa', 'Khối lượng (kg)',
        'COD (VNĐ)', 'Tổng cước (VNĐ)', 'Tài xế', 'Kho', 'Ngày tạo',
      ],
      filteredOrders.map((o) => [
        o.tracking_code,
        ORDER_STATUS_META[o.status]?.label ?? o.status,
        SERVICE_TYPE_META[o.service_type]?.label ?? o.service_type,
        o.sender_name,
        o.sender_phone,
        o.sender_province,
        o.receiver_name,
        o.receiver_phone,
        o.receiver_province,
        o.item_name,
        o.weight_kg,
        o.cod_amount,
        o.total_fee,
        o.driver_name ?? '',
        o.warehouse_name ?? '',
        formatDateTime(o.created_at),
      ]),
    );
    onToast('info', 'Đã xuất file CSV', `${filteredOrders.length} đơn hàng đã được tải xuống.`);
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-up">
      {/* Filters */}
      <div className="card p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã vận đơn, tên, SĐT người gửi/nhận, hàng hóa..."
              className="input-field pl-10"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="input-field w-full sm:w-auto max-w-full min-w-0 py-2 text-xs font-semibold"
            >
              <option value="all">Tất cả dịch vụ</option>
              <option value="standard">Tiêu chuẩn</option>
              <option value="express">Giao nhanh</option>
              <option value="same_day">Hỏa tốc</option>
              <option value="freight">Hàng nặng</option>
            </select>
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="input-field w-full sm:w-auto max-w-full min-w-0 py-2 text-xs font-semibold"
            >
              <option value="all">Tất cả kho</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleExport} className="btn-secondary w-full sm:w-auto py-2 px-3 text-xs">
              <Download className="h-3.5 w-3.5" /> Xuất CSV
            </button>
            <button
              type="button"
              onClick={() => onNavigate('create-order')}
              className="btn-primary w-full sm:w-auto py-2 px-3.5 text-xs"
            >
              <Plus className="h-4 w-4" /> Tạo đơn
            </button>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {getCount(tab.id)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Mã vận đơn</th>
                <th className="py-3 px-4">Người gửi → Nhận</th>
                <th className="py-3 px-4">Hàng hóa</th>
                <th className="py-3 px-4">Dịch vụ</th>
                <th className="py-3 px-4">Tài xế / Kho</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Cước / COD</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-brand-50/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => openDetail(order)}
                        className="font-mono font-bold text-brand-700 hover:underline text-left"
                      >
                        {order.tracking_code}
                      </button>
                      <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(order.created_at)}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        {order.sender_province.split('(')[0].trim()} → {order.receiver_province.split('(')[0].trim()}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]">
                        {order.sender_name} → {order.receiver_name}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800 truncate max-w-[180px]">{order.item_name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {order.weight_kg} kg {order.fragile === 1 ? '• Dễ vỡ' : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <ServiceBadge service={order.service_type} />
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-700 truncate max-w-[150px]">
                        {order.driver_name || <span className="text-amber-600 italic">Chưa gán tài xế</span>}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[150px]">
                        {order.warehouse_code || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.status} short />
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-900">{formatVND(order.total_fee)}</p>
                      {order.cod_amount > 0 && (
                        <p className="text-[10px] font-semibold text-amber-700 mt-0.5">
                          COD: {formatVND(order.cod_amount)}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(order)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                          title="Xem chi tiết & cập nhật"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintOrder(order)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                          title="In phiếu vận đơn"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(order)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Xóa đơn hàng"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="card p-8 text-center text-xs text-slate-400">Không tìm thấy đơn hàng nào.</div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} className="card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <button
                    type="button"
                    onClick={() => openDetail(order)}
                    className="font-mono text-sm font-bold text-brand-700"
                  >
                    {order.tracking_code}
                  </button>
                  <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(order.created_at)}</p>
                </div>
                <StatusBadge status={order.status} short />
              </div>
              <div className="text-xs">
                <p className="font-bold text-slate-800">{order.item_name}</p>
                <p className="text-slate-500 mt-1 flex items-center gap-1.5">
                  <span>{order.sender_province.split('(')[0].trim()}</span>
                  <ArrowRight className="h-3 w-3 text-brand-500" />
                  <span>{order.receiver_province.split('(')[0].trim()}</span>
                </p>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                <div>
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatVND(order.total_fee)}
                  </p>
                  {order.cod_amount > 0 && (
                    <p className="text-[10px] font-semibold text-amber-700">
                      COD: {formatVND(order.cod_amount)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPrintOrder(order)}
                    className="btn-secondary py-1.5 px-2.5 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(order)}
                    className="btn-soft py-1.5 px-3 text-xs"
                  >
                    Chi tiết
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Order Detail & Dispatch Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Vận đơn ${selectedOrder.tracking_code}` : ''}
        subtitle={selectedOrder ? `${selectedOrder.item_name} • ${formatDateTime(selectedOrder.created_at)}` : ''}
        size="xl"
        footer={
          selectedOrder && (
            <>
              <button type="button" onClick={() => onPrintOrder(selectedOrder)} className="btn-secondary w-full sm:w-auto">
                <Printer className="h-4 w-4" /> In vận đơn
              </button>
              {ORDER_STATUS_META[selectedOrder.status]?.nextStatus && (
                <button
                  type="button"
                  onClick={() => handleSaveUpdate(ORDER_STATUS_META[selectedOrder.status].nextStatus)}
                  className="btn-soft w-full sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {ORDER_STATUS_META[selectedOrder.status].nextActionLabel}
                </button>
              )}
              <button type="button" onClick={() => handleSaveUpdate()} className="btn-primary w-full sm:w-auto">
                Lưu cập nhật
              </button>
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-5">
            {/* Stepper */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <StatusBadge status={selectedOrder.status} />
                <span className="text-xs font-bold text-brand-700 tabular-nums">
                  Tiến độ: {Math.round(selectedOrder.progress_pct)}%
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ORDER_STEPS.map((step, idx) => {
                  const curIdx = ORDER_STATUS_META[selectedOrder.status]?.stepIndex ?? -1;
                  const done = curIdx >= idx;
                  const current = curIdx === idx;
                  return (
                    <div key={step.status} className="text-center">
                      <div
                        className={`h-2 rounded-full mb-1.5 ${
                          current ? 'bg-brand-600 animate-pulse' : done ? 'bg-brand-700' : 'bg-slate-200'
                        }`}
                      />
                      <p className={`text-[10px] font-semibold ${done ? 'text-brand-800' : 'text-slate-400'}`}>
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sender & Receiver */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Người gửi</p>
                <p className="text-sm font-bold text-slate-900">{selectedOrder.sender_name}</p>
                <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
                  <Phone className="h-3.5 w-3.5 text-slate-400" /> {selectedOrder.sender_phone}
                </p>
                <p className="text-xs text-slate-600 flex items-start gap-1.5 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{selectedOrder.sender_address}, {selectedOrder.sender_province}</span>
                </p>
              </div>
              <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-3.5">
                <p className="text-[11px] font-bold uppercase text-brand-700 mb-1.5">Người nhận</p>
                <p className="text-sm font-bold text-slate-900">{selectedOrder.receiver_name}</p>
                <p className="text-xs text-brand-700 font-semibold flex items-center gap-1.5 mt-1">
                  <Phone className="h-3.5 w-3.5" /> {selectedOrder.receiver_phone}
                </p>
                <p className="text-xs text-slate-700 flex items-start gap-1.5 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0 mt-0.5" />
                  <span>{selectedOrder.receiver_address}, {selectedOrder.receiver_province}</span>
                </p>
              </div>
            </div>

            {/* Fee & Parcel Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-400 font-medium">Dịch vụ / Khoảng cách</p>
                <p className="font-bold text-slate-900 mt-1">
                  {SERVICE_TYPE_META[selectedOrder.service_type]?.label} • {selectedOrder.distance_km} km
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-400 font-medium">Khối lượng tính cước</p>
                <p className="font-bold text-slate-900 mt-1 tabular-nums">
                  {selectedOrder.chargeable_weight_kg} kg
                  {selectedOrder.fragile === 1 && (
                    <span className="ml-1.5 text-amber-600 inline-flex items-center gap-0.5">
                      <AlertTriangle className="h-3 w-3" /> Dễ vỡ
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-3">
                <p className="text-amber-700 font-medium">Thu hộ (COD)</p>
                <p className="font-extrabold text-amber-800 mt-1 tabular-nums">
                  {formatVND(selectedOrder.cod_amount)}
                </p>
              </div>
              <div className="rounded-xl bg-brand-50 p-3">
                <p className="text-brand-700 font-medium">Tổng cước phí</p>
                <p className="font-extrabold text-brand-800 mt-1 tabular-nums">
                  {formatVND(selectedOrder.total_fee)}
                </p>
              </div>
            </div>

            {/* Dispatch & Status Update Form */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Điều phối &amp; Cập nhật trạng thái
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="label-text">Trạng thái</label>
                  <select value={updStatus} onChange={(e) => setUpdStatus(e.target.value as OrderStatus)} className="input-field py-2 text-xs">
                    <option value="pending">Chờ lấy hàng</option>
                    <option value="picked_up">Đã lấy hàng</option>
                    <option value="in_warehouse">Đang tại kho</option>
                    <option value="in_transit">Đang vận chuyển</option>
                    <option value="out_for_delivery">Đang giao hàng</option>
                    <option value="delivered">Đã giao hàng</option>
                    <option value="failed">Giao thất bại</option>
                  </select>
                </div>
                <div>
                  <label className="label-text inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" /> Tài xế
                  </label>
                  <select value={updDriverId} onChange={(e) => setUpdDriverId(e.target.value)} className="input-field py-2 text-xs">
                    <option value="">-- Chưa phân công --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.region})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text inline-flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5" /> Phương tiện
                  </label>
                  <select value={updVehicleId} onChange={(e) => setUpdVehicleId(e.target.value)} className="input-field py-2 text-xs">
                    <option value="">-- Chưa gán xe --</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate_number} - {v.type}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text inline-flex items-center gap-1">
                    <WarehouseIcon className="h-3.5 w-3.5" /> Kho phụ trách
                  </label>
                  <select value={updWarehouseId} onChange={(e) => setUpdWarehouseId(e.target.value)} className="input-field py-2 text-xs">
                    <option value="">-- Chưa chọn kho --</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Vị trí hiện tại</label>
                  <input
                    type="text"
                    value={updLocation}
                    onChange={(e) => setUpdLocation(e.target.value)}
                    placeholder="VD: Trạm trung chuyển Đà Nẵng"
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="label-text">Ghi chú cập nhật hành trình</label>
                  <input
                    type="text"
                    value={updNote}
                    onChange={(e) => setUpdNote(e.target.value)}
                    placeholder="VD: Đã bàn giao cho ca giao hàng sáng..."
                    className="input-field py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Event Timeline */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-brand-600" /> Lịch sử hành trình
              </h4>
              <div className="space-y-3 border-l-2 border-brand-100 pl-4 ml-2">
                {(selectedOrder.events ?? []).map((ev, idx) => (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-brand-600 ring-4 ring-brand-100' : 'bg-slate-300'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={`text-xs font-bold ${idx === 0 ? 'text-brand-800' : 'text-slate-700'}`}>
                        {ev.title}
                      </p>
                      <span className="text-[11px] text-slate-400">{formatDateTime(ev.created_at)}</span>
                    </div>
                    {ev.description && <p className="text-xs text-slate-600 mt-0.5">{ev.description}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {ev.location}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa đơn hàng"
        message={`Bạn có chắc muốn xóa vận đơn ${deleteTarget?.tracking_code}? Toàn bộ lịch sử hành trình liên quan sẽ bị xóa vĩnh viễn.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
