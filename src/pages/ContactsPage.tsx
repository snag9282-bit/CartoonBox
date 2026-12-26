import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Building2,
  Download,
  Send,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { VIETNAM_PROVINCES } from '../services/geo';
import type { Contact, ContactRole } from '../types/logistics';
import { exportToCsv, formatCompactVND, formatVND } from '../utils/format';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const ROLE_LABELS: Record<ContactRole, { label: string; cls: string }> = {
  sender: { label: 'Người gửi', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  receiver: { label: 'Người nhận', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  both: { label: 'Gửi & Nhận', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

const EMPTY_FORM = {
  name: '',
  company: '',
  phone: '',
  email: '',
  role: 'both' as ContactRole,
  address: '',
  province: 'TP. Hồ Chí Minh',
  notes: '',
};

export function ContactsPage({
  onCreateOrderWithContact,
  onToast,
}: {
  onCreateOrderWithContact: (contact: Contact, asRole: 'sender' | 'receiver') => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { contacts, createContact, updateContact, deleteContact } = useLogistics();
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (roleFilter !== 'all' && c.role !== roleFilter && c.role !== 'both') return false;
      if (q) {
        const hay = [c.name, c.company ?? '', c.phone, c.province, c.address].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, roleFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    setForm({
      name: c.name,
      company: c.company ?? '',
      phone: c.phone,
      email: c.email ?? '',
      role: c.role,
      address: c.address,
      province: c.province,
      notes: c.notes ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateContact(editing.id, form);
      onToast('success', 'Đã cập nhật thông tin liên hệ', form.name);
    } else {
      createContact(form);
      onToast('success', 'Đã thêm liên hệ mới', form.name);
    }
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteContact(deleteTarget.id);
    onToast('success', 'Đã xóa liên hệ', deleteTarget.name);
    setDeleteTarget(null);
  };

  const handleExport = () => {
    exportToCsv(
      'danh-ba-swiftlogix.csv',
      ['Họ tên', 'Công ty', 'Vai trò', 'SĐT', 'Email', 'Tỉnh/Thành', 'Địa chỉ', 'Đơn đã gửi', 'Đơn đã nhận', 'Tổng cước'],
      filtered.map((c) => [
        c.name, c.company ?? '', ROLE_LABELS[c.role]?.label ?? c.role, c.phone, c.email ?? '',
        c.province, c.address, c.sent_count ?? 0, c.received_count ?? 0, c.total_spent ?? 0,
      ]),
    );
    onToast('info', 'Đã xuất danh bạ CSV', `${filtered.length} liên hệ.`);
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-up">
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên, công ty, SĐT, tỉnh/thành..." className="input-field pl-10" />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'sender', label: 'Người gửi' },
              { id: 'receiver', label: 'Người nhận' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                  roleFilter === tab.id ? 'bg-brand-700 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExport} className="btn-secondary py-2 px-3 text-xs">
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </button>
          <button type="button" onClick={openAdd} className="btn-primary py-2 px-3.5 text-xs">
            <Plus className="h-4 w-4" /> Thêm liên hệ
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-xs text-slate-400">Không tìm thấy liên hệ phù hợp.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const roleMeta = ROLE_LABELS[c.role] ?? ROLE_LABELS.both;
            return (
              <div key={c.id} className="card p-4 flex flex-col justify-between gap-3 hover:shadow-card-hover transition-all">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{c.name}</h3>
                      {c.company && (
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                          <Building2 className="h-3 w-3 shrink-0" /> {c.company}
                        </p>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${roleMeta.cls}`}>
                      {roleMeta.label}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Phone className="h-3.5 w-3.5 text-brand-600 shrink-0" /> {c.phone}
                    </p>
                    {c.email && (
                      <p className="flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" /> {c.email}
                      </p>
                    )}
                    <p className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{c.address}, {c.province}</span>
                    </p>
                  </div>

                  {c.notes && (
                    <p className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 italic">
                      {c.notes}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="rounded-lg bg-brand-50/60 py-1.5">
                      <p className="font-extrabold text-brand-800 tabular-nums">{c.sent_count ?? 0}</p>
                      <p className="text-[10px] text-slate-500">Đã gửi</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50/60 py-1.5">
                      <p className="font-extrabold text-emerald-700 tabular-nums">{c.received_count ?? 0}</p>
                      <p className="text-[10px] text-slate-500">Đã nhận</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 py-1.5" title={formatVND(c.total_spent ?? 0)}>
                      <p className="font-extrabold text-slate-800 tabular-nums truncate px-1">
                        {formatCompactVND(c.total_spent ?? 0)}
                      </p>
                      <p className="text-[10px] text-slate-500">Tổng cước</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onCreateOrderWithContact(c, c.role === 'receiver' ? 'receiver' : 'sender')
                      }
                      className="btn-soft py-1.5 px-3 text-xs flex-1"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {c.role === 'receiver' ? 'Giao đến' : 'Tạo đơn gửi'}
                    </button>
                    <button type="button" onClick={() => openEdit(c)} className="rounded-xl p-2 border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-brand-700" title="Sửa">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="rounded-xl p-2 border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Xóa">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa thông tin liên hệ' : 'Thêm người gửi / người nhận mới'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Hủy</button>
            <button type="submit" form="contact-form" className="btn-primary">
              {editing ? 'Lưu thay đổi' : 'Thêm liên hệ'}
            </button>
          </>
        }
      >
        <form id="contact-form" onSubmit={handleSave} className="space-y-3.5">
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
              <label className="label-text">Công ty / Cửa hàng</label>
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Vai trò</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as ContactRole })} className="input-field">
                <option value="both">Người gửi &amp; Người nhận</option>
                <option value="sender">Chỉ Người gửi</option>
                <option value="receiver">Chỉ Người nhận</option>
              </select>
            </div>
            <div>
              <label className="label-text">Tỉnh / Thành phố *</label>
              <select value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="input-field">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Địa chỉ chi tiết *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Ghi chú</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field resize-none" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa liên hệ"
        message={`Bạn có chắc muốn xóa "${deleteTarget?.name}" khỏi danh bạ?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
