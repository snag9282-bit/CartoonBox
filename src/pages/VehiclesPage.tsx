import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Truck,
  Fuel,
  Wrench,
  Edit3,
  Trash2,
  UserCheck,
  Box,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import type { Vehicle, VehicleStatus } from '../types/logistics';
import { formatDate, VEHICLE_STATUS_META } from '../utils/format';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const EMPTY_VEHICLE = {
  plate_number: '',
  type: 'Xe tải 1.5 tấn',
  brand: '',
  max_weight_kg: 1500,
  volume_m3: 9,
  fuel_type: 'Dầu Diesel',
  last_maintenance: new Date().toISOString().slice(0, 10),
  status: 'available' as VehicleStatus,
  notes: '',
};

export function VehiclesPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { vehicles, createVehicle, updateVehicle, deleteVehicle } = useLogistics();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (q) {
        const hay = [v.plate_number, v.type, v.brand, v.notes ?? ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vehicles, statusFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_VEHICLE);
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setForm({
      plate_number: v.plate_number,
      type: v.type,
      brand: v.brand,
      max_weight_kg: v.max_weight_kg,
      volume_m3: v.volume_m3,
      fuel_type: v.fuel_type,
      last_maintenance: v.last_maintenance ?? '',
      status: v.status,
      notes: v.notes ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        updateVehicle(editing.id, form);
        onToast('success', 'Đã cập nhật phương tiện', form.plate_number);
      } else {
        createVehicle(form);
        onToast('success', 'Đã thêm phương tiện mới', form.plate_number);
      }
      setModalOpen(false);
    } catch (err) {
      onToast('error', 'Lưu thất bại', (err as Error).message);
    }
  };

  const quickStatus = (v: Vehicle, status: VehicleStatus) => {
    updateVehicle(v.id, { status });
    onToast('info', 'Cập nhật trạng thái xe', `${v.plate_number} → ${VEHICLE_STATUS_META[status].label}`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteVehicle(deleteTarget.id);
    onToast('success', 'Đã xóa phương tiện', deleteTarget.plate_number);
    setDeleteTarget(null);
  };

  const countBy = (st: VehicleStatus) => vehicles.filter((v) => v.status === st).length;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-up">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Tổng đội xe', val: vehicles.length, cls: 'bg-slate-50 text-slate-900' },
          { label: 'Sẵn sàng', val: countBy('available'), cls: 'bg-emerald-50 text-emerald-700' },
          { label: 'Đang vận hành', val: countBy('in_use'), cls: 'bg-brand-50 text-brand-700' },
          { label: 'Đang bảo trì', val: countBy('maintenance'), cls: 'bg-amber-50 text-amber-700' },
        ].map((k) => (
          <div key={k.label} className="card p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">{k.label}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{k.val}</p>
            </div>
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-extrabold text-sm ${k.cls}`}>
              {k.val}
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm biển số, loại xe, hãng..." className="input-field pl-10" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field sm:w-48">
            <option value="all">Tất cả trạng thái</option>
            <option value="available">Sẵn sàng</option>
            <option value="in_use">Đang vận hành</option>
            <option value="maintenance">Đang bảo trì</option>
          </select>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary py-2 px-4 text-xs">
          <Plus className="h-4 w-4" /> Thêm phương tiện
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((v) => {
          const meta = VEHICLE_STATUS_META[v.status];
          const cargoKg = Number(v.current_cargo_kg || 0);
          const loadPct = Math.min(100, Math.round((cargoKg / Math.max(1, v.max_weight_kg)) * 100));
          return (
            <div key={v.id} className="card p-4 space-y-3.5 hover:shadow-card-hover transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-extrabold text-slate-900 tracking-wide">
                      {v.plate_number}
                    </span>
                    <p className="text-xs font-semibold text-slate-700 mt-1 truncate">
                      {v.type} • {v.brand}
                    </p>
                  </div>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-500">Tải trọng đang chở</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {cargoKg.toFixed(1)} / {v.max_weight_kg.toLocaleString('vi-VN')} kg ({loadPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      loadPct > 85 ? 'bg-rose-500' : loadPct > 60 ? 'bg-amber-500' : 'bg-brand-600'
                    }`}
                    style={{ width: `${loadPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Box className="h-3.5 w-3.5 text-slate-400" /> {v.volume_m3} m³
                </p>
                <p className="flex items-center gap-1.5">
                  <Fuel className="h-3.5 w-3.5 text-slate-400" /> {v.fuel_type}
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <UserCheck className="h-3.5 w-3.5 text-brand-600" /> {v.assigned_driver_name || 'Chưa gán TX'}
                </p>
                <p className="flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-slate-400" /> {formatDate(v.last_maintenance)}
                </p>
              </div>

              {v.notes && (
                <p className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 italic">
                  {v.notes}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500">
                  {v.active_orders ?? 0} đơn trên xe
                </span>
                <div className="flex items-center gap-1">
                  <select
                    value={v.status}
                    onChange={(e) => quickStatus(v, e.target.value as VehicleStatus)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700"
                  >
                    <option value="available">Sẵn sàng</option>
                    <option value="in_use">Đang chạy</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                  <button type="button" onClick={() => openEdit(v)} className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(v)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa phương tiện' : 'Thêm phương tiện mới'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Hủy</button>
            <button type="submit" form="vehicle-form" className="btn-primary">Lưu phương tiện</button>
          </>
        }
      >
        <form id="vehicle-form" onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Biển số xe *</label>
              <input required value={form.plate_number} onChange={(e) => setForm({ ...form, plate_number: e.target.value })} placeholder="51D-123.45" className="input-field font-mono uppercase" />
            </div>
            <div>
              <label className="label-text">Loại xe *</label>
              <input required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="Xe tải 2.5 tấn" className="input-field" />
            </div>
            <div>
              <label className="label-text">Hãng &amp; Dòng xe *</label>
              <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Isuzu NPR 400" className="input-field" />
            </div>
            <div>
              <label className="label-text">Nhiên liệu</label>
              <select value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} className="input-field">
                <option value="Dầu Diesel">Dầu Diesel</option>
                <option value="Xăng">Xăng</option>
                <option value="Điện">Điện</option>
              </select>
            </div>
            <div>
              <label className="label-text">Tải trọng tối đa (kg)</label>
              <input type="number" min="10" value={form.max_weight_kg} onChange={(e) => setForm({ ...form, max_weight_kg: Number(e.target.value) })} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Thể tích thùng (m³)</label>
              <input type="number" min="0.1" step="0.1" value={form.volume_m3} onChange={(e) => setForm({ ...form, volume_m3: Number(e.target.value) })} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Ngày bảo trì gần nhất</label>
              <input type="date" value={form.last_maintenance} onChange={(e) => setForm({ ...form, last_maintenance: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Trạng thái</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as VehicleStatus })} className="input-field">
                <option value="available">Sẵn sàng</option>
                <option value="in_use">Đang vận hành</option>
                <option value="maintenance">Đang bảo trì</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Ghi chú tuyến khai thác</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field resize-none" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa phương tiện"
        message={`Bạn có chắc muốn xóa xe biển số ${deleteTarget?.plate_number}?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
