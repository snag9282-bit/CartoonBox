import { useMemo, useState } from 'react';
import {
  Warehouse as WarehouseIcon,
  Plus,
  ArrowDownToLine,
  ArrowUpFromLine,
  MapPin,
  Phone,
  User,
  Edit3,
  Trash2,
  Maximize2,
  History,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { VIETNAM_PROVINCES } from '../services/geo';
import type { Warehouse } from '../types/logistics';
import { formatDateTime } from '../utils/format';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const EMPTY_WH = {
  name: '',
  province: 'TP. Hồ Chí Minh',
  address: '',
  manager_name: '',
  phone: '',
  capacity_units: 350,
  area_sqm: 2000,
  status: 'active' as 'active' | 'maintenance',
};

export function WarehousesPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const {
    warehouses,
    warehouseLogs,
    orders,
    createWarehouse,
    updateWarehouse,
    deleteWarehouse,
    recordWarehouseMovement,
  } = useLogistics();

  const eligibleOrders = useMemo(
    () => orders.filter((o) => o.status !== 'delivered'),
    [orders],
  );

  const [whModalOpen, setWhModalOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [form, setForm] = useState(EMPTY_WH);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [moveWhId, setMoveWhId] = useState<number | null>(null);
  const [moveAction, setMoveAction] = useState<'inbound' | 'outbound'>('inbound');
  const [moveOrderId, setMoveOrderId] = useState('');
  const [moveQty, setMoveQty] = useState(1);
  const [moveOperator, setMoveOperator] = useState('Nguyễn Minh Tuấn');
  const [moveNote, setMoveNote] = useState('');

  const openMovement = (wh: Warehouse, action: 'inbound' | 'outbound') => {
    setMoveWhId(wh.id);
    setMoveAction(action);
    setMoveOperator(wh.manager_name);
    setMoveOrderId('');
    setMoveQty(1);
    setMoveNote('');
    setMoveModalOpen(true);
  };

  const handleSaveWh = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateWarehouse(editing.id, form);
      onToast('success', 'Đã cập nhật thông tin kho', form.name);
    } else {
      createWarehouse(form);
      onToast('success', 'Đã thêm kho hàng mới', form.name);
    }
    setWhModalOpen(false);
  };

  const handleMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveWhId) return;
    recordWarehouseMovement(moveWhId, {
      action: moveAction,
      order_id: moveOrderId ? Number(moveOrderId) : null,
      quantity: Number(moveQty) || 1,
      operator_name: moveOperator,
      note: moveNote || undefined,
    });
    onToast(
      'success',
      moveAction === 'inbound' ? 'Đã ghi nhận nhập kho' : 'Đã ghi nhận xuất kho',
      `Số lượng: ${moveQty} kiện`,
    );
    setMoveModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteWarehouse(deleteTarget.id);
    onToast('success', 'Đã xóa kho hàng', deleteTarget.name);
    setDeleteTarget(null);
  };

  const totalCap = warehouses.reduce((s, w) => s + w.capacity_units, 0);
  const totalLoad = warehouses.reduce((s, w) => s + w.current_load, 0);
  const avgUtil = totalCap > 0 ? Math.round((totalLoad / totalCap) * 100) : 0;

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Tổng số kho hub</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{warehouses.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Tổng sức chứa</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {totalCap.toLocaleString('vi-VN')} <span className="text-xs font-semibold text-slate-400">kiện</span>
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Đang lưu trữ</p>
          <p className="text-2xl font-extrabold text-brand-700 mt-1 tabular-nums">
            {totalLoad.toLocaleString('vi-VN')} <span className="text-xs font-semibold text-slate-400">kiện</span>
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Tỷ lệ lấp đầy TB</p>
          <p className={`text-2xl font-extrabold mt-1 tabular-nums ${avgUtil >= 85 ? 'text-rose-600' : avgUtil >= 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {avgUtil}%
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Danh sách trung tâm phân loại &amp; kho hàng</h2>
          <p className="text-xs text-slate-500">Thực hiện nhập / xuất kho trực tiếp và đồng bộ trạng thái đơn hàng</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm(EMPTY_WH);
            setWhModalOpen(true);
          }}
          className="btn-primary py-2 px-4 text-xs shrink-0"
        >
          <Plus className="h-4 w-4" /> Thêm kho mới
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {warehouses.map((wh) => {
          const pct = Math.min(100, Math.round((wh.current_load / Math.max(1, wh.capacity_units)) * 100));
          const barCls = pct >= 90 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-brand-600';
          return (
            <div key={wh.id} className="card p-5 space-y-4 hover:shadow-card-hover transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-2xl bg-brand-700 text-white flex items-center justify-center shrink-0">
                    <WarehouseIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{wh.name}</h3>
                    <span className="font-mono text-[11px] font-bold text-brand-700">{wh.code}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(wh);
                      setForm({
                        name: wh.name,
                        province: wh.province,
                        address: wh.address,
                        manager_name: wh.manager_name,
                        phone: wh.phone,
                        capacity_units: wh.capacity_units,
                        area_sqm: wh.area_sqm,
                        status: wh.status,
                      });
                      setWhModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(wh)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">Công suất lưu trữ</span>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {wh.current_load} / {wh.capacity_units} kiện ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${barCls}`} style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{wh.address}</span>
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <p className="flex items-center gap-1.5 truncate">
                    <User className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {wh.manager_name}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {wh.phone}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Maximize2 className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {wh.area_sqm.toLocaleString('vi-VN')} m²
                  </p>
                  <p className="font-semibold text-brand-700">
                    {wh.stored_orders_count ?? 0} đơn chờ xuất
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => openMovement(wh, 'inbound')} className="btn-soft py-2 px-3 text-xs">
                  <ArrowDownToLine className="h-3.5 w-3.5" /> Nhập kho
                </button>
                <button type="button" onClick={() => openMovement(wh, 'outbound')} className="btn-secondary py-2 px-3 text-xs">
                  <ArrowUpFromLine className="h-3.5 w-3.5" /> Xuất kho
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="h-4 w-4 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900">Nhật ký nhập / xuất kho gần đây</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">Thời gian</th>
                <th className="py-2.5 px-4">Kho hàng</th>
                <th className="py-2.5 px-4">Loại phiếu</th>
                <th className="py-2.5 px-4">Mã vận đơn</th>
                <th className="py-2.5 px-4">Số kiện</th>
                <th className="py-2.5 px-4">Người thực hiện</th>
                <th className="py-2.5 px-4">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {warehouseLogs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">{l.warehouse_name}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        l.action === 'inbound'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {l.action === 'inbound' ? 'Nhập kho' : 'Xuất kho'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-brand-700">{l.tracking_code || '—'}</td>
                  <td className="py-2.5 px-4 font-bold tabular-nums">{l.quantity}</td>
                  <td className="py-2.5 px-4 text-slate-700">{l.operator_name}</td>
                  <td className="py-2.5 px-4 text-slate-500 max-w-[260px] truncate">{l.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={whModalOpen}
        onClose={() => setWhModalOpen(false)}
        title={editing ? 'Chỉnh sửa kho hàng' : 'Thêm kho hàng mới'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setWhModalOpen(false)}>Hủy</button>
            <button type="submit" form="wh-form" className="btn-primary">Lưu kho hàng</button>
          </>
        }
      >
        <form id="wh-form" onSubmit={handleSaveWh} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Tên kho *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Tỉnh / Thành phố *</label>
              <select value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="input-field">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Người quản lý</label>
              <input value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Số điện thoại</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Sức chứa tối đa (kiện)</label>
              <input type="number" min="10" value={form.capacity_units} onChange={(e) => setForm({ ...form, capacity_units: Number(e.target.value) })} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Diện tích (m²)</label>
              <input type="number" min="100" value={form.area_sqm} onChange={(e) => setForm({ ...form, area_sqm: Number(e.target.value) })} className="input-field tabular-nums" />
            </div>
          </div>
          <div>
            <label className="label-text">Địa chỉ chi tiết *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>
        </form>
      </Modal>

      <Modal
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        title={moveAction === 'inbound' ? 'Ghi nhận nhập kho' : 'Ghi nhận xuất kho điều phối'}
        subtitle={warehouses.find((w) => w.id === moveWhId)?.name}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setMoveModalOpen(false)}>Hủy</button>
            <button type="submit" form="move-form" className="btn-primary">Xác nhận phiếu</button>
          </>
        }
      >
        <form id="move-form" onSubmit={handleMovement} className="space-y-3.5">
          <div>
            <label className="label-text">Chọn đơn hàng liên kết (tùy chọn)</label>
            <select value={moveOrderId} onChange={(e) => setMoveOrderId(e.target.value)} className="input-field">
              <option value="">-- Nhập/xuất lô hàng chung --</option>
              {eligibleOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.tracking_code} — {o.item_name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Số kiện</label>
              <input type="number" min="1" value={moveQty} onChange={(e) => setMoveQty(Number(e.target.value))} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Người thực hiện</label>
              <input required value={moveOperator} onChange={(e) => setMoveOperator(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="label-text">Ghi chú</label>
            <textarea rows={2} value={moveNote} onChange={(e) => setMoveNote(e.target.value)} placeholder="VD: Đã quét mã kiểm đếm nguyên vẹn..." className="input-field resize-none" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa kho hàng"
        message={`Bạn có chắc muốn xóa ${deleteTarget?.name} (${deleteTarget?.code})?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
