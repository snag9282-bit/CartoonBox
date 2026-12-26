import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Phone,
  Star,
  Truck,
  Edit3,
  Trash2,
  MapPin,
  CreditCard,
  CheckCircle2,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { VIETNAM_PROVINCES } from '../services/geo';
import type { Driver, DriverStatus } from '../types/logistics';
import { DRIVER_STATUS_META } from '../utils/format';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const EMPTY_DRIVER = {
  name: '',
  phone: '',
  email: '',
  license_number: '',
  license_class: 'C',
  region: 'TP. Hồ Chí Minh',
  vehicle_id: '',
  status: 'available' as DriverStatus,
};

export function DriversPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { drivers, vehicles, createDriver, updateDriver, deleteDriver } = useLogistics();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [form, setForm] = useState(EMPTY_DRIVER);
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (q) {
        const hay = [d.name, d.code, d.phone, d.region, d.license_number].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [drivers, statusFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_DRIVER);
    setModalOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditing(d);
    setForm({
      name: d.name,
      phone: d.phone,
      email: d.email ?? '',
      license_number: d.license_number,
      license_class: d.license_class,
      region: d.region,
      vehicle_id: d.vehicle_id ? String(d.vehicle_id) : '',
      status: d.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : null };
    if (editing) {
      updateDriver(editing.id, payload);
      onToast('success', 'Đã cập nhật tài xế', form.name);
    } else {
      createDriver(payload);
      onToast('success', 'Đã thêm tài xế mới', form.name);
    }
    setModalOpen(false);
  };

  const quickStatus = (d: Driver, status: DriverStatus) => {
    updateDriver(d.id, { status });
    onToast('info', 'Cập nhật trạng thái tài xế', `${d.name} → ${DRIVER_STATUS_META[status].label}`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteDriver(deleteTarget.id);
    onToast('success', 'Đã xóa tài xế', deleteTarget.name);
    setDeleteTarget(null);
  };

  const countBy = (st: DriverStatus) => drivers.filter((d) => d.status === st).length;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-up">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Tổng tài xế', val: drivers.length, cls: 'text-slate-900 bg-slate-50' },
          { label: 'Sẵn sàng nhận đơn', val: countBy('available'), cls: 'text-emerald-700 bg-emerald-50' },
          { label: 'Đang giao hàng', val: countBy('on_delivery'), cls: 'text-brand-700 bg-brand-50' },
          { label: 'Đang nghỉ phép', val: countBy('off_duty'), cls: 'text-slate-600 bg-slate-100' },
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
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, mã TX, SĐT, khu vực..." className="input-field pl-10" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field sm:w-48">
            <option value="all">Tất cả trạng thái</option>
            <option value="available">Sẵn sàng</option>
            <option value="on_delivery">Đang giao hàng</option>
            <option value="off_duty">Nghỉ phép</option>
          </select>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary py-2 px-4 text-xs">
          <Plus className="h-4 w-4" /> Thêm tài xế
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((d) => {
          const initials = d.name
            .split(' ')
            .slice(-2)
            .map((w) => w[0])
            .join('')
            .toUpperCase();
          const meta = DRIVER_STATUS_META[d.status];
          return (
            <div key={d.id} className="card p-4 space-y-3.5 hover:shadow-card-hover transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{d.name}</h3>
                    <p className="text-[11px] font-mono font-semibold text-brand-700">{d.code}</p>
                    <p className="text-[11px] text-amber-600 font-semibold flex items-center gap-1 mt-0.5">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {d.rating.toFixed(1)}
                      <span className="text-slate-400 font-normal">• {d.completed_orders} chuyến</span>
                    </p>
                  </div>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {d.phone}
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {d.region.split('(')[0].trim()}
                </p>
                <p className="flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-slate-400 shrink-0" /> Hạng {d.license_class}
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <Truck className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                  <span className="font-mono font-semibold text-slate-800">{d.vehicle_plate || 'Chưa gán'}</span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {d.active_orders ?? 0} đơn đang phụ trách
                </span>
                <div className="flex items-center gap-1">
                  <select
                    value={d.status}
                    onChange={(e) => quickStatus(d, e.target.value as DriverStatus)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500"
                  >
                    <option value="available">Sẵn sàng</option>
                    <option value="on_delivery">Đang giao</option>
                    <option value="off_duty">Nghỉ phép</option>
                  </select>
                  <button type="button" onClick={() => openEdit(d)} className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-700">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(d)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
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
        title={editing ? 'Chỉnh sửa thông tin tài xế' : 'Thêm tài xế mới'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Hủy</button>
            <button type="submit" form="driver-form" className="btn-primary">Lưu tài xế</button>
          </>
        }
      >
        <form id="driver-form" onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Họ và tên *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Số điện thoại *</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Số GPLX *</label>
              <input required value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Hạng bằng</label>
              <select value={form.license_class} onChange={(e) => setForm({ ...form, license_class: e.target.value })} className="input-field">
                {['A1', 'B2', 'C', 'D', 'FC'].map((cls) => (
                  <option key={cls} value={cls}>Hạng {cls}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Khu vực hoạt động</label>
              <select value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="input-field">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Phương tiện phụ trách</label>
              <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} className="input-field">
                <option value="">-- Chưa gán xe --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.plate_number} ({v.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Trạng thái</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DriverStatus })} className="input-field">
                <option value="available">Sẵn sàng</option>
                <option value="on_delivery">Đang giao hàng</option>
                <option value="off_duty">Nghỉ phép</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa tài xế"
        message={`Bạn có chắc muốn xóa tài xế ${deleteTarget?.name} (${deleteTarget?.code})?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
