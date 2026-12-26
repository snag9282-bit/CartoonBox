import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Bell,
  Plus,
  Database,
  CheckCheck,
  Download,
  Upload,
  RotateCcw,
} from 'lucide-react';
import type { LiveNotification, PageId } from '../../types/logistics';
import { formatRelativeTime } from '../../utils/format';

const PAGE_TITLES: Record<PageId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tổng quan vận hành', subtitle: 'Giám sát hoạt động giao nhận & doanh thu toàn quốc' },
  orders: { title: 'Quản lý đơn hàng', subtitle: 'Theo dõi, điều phối và cập nhật trạng thái vận đơn' },
  'create-order': { title: 'Tạo đơn hàng mới', subtitle: 'Khởi tạo vận đơn và tính cước vận chuyển tự động' },
  tracking: { title: 'Theo dõi hành trình', subtitle: 'Giám sát vị trí phương tiện trên bản đồ Việt Nam' },
  lookup: { title: 'Tra cứu vận đơn', subtitle: 'Kiểm tra lịch sử giao nhận theo mã vận đơn hoặc SĐT' },
  contacts: { title: 'Người gửi & Người nhận', subtitle: 'Quản lý danh bạ đối tác và khách hàng thân thiết' },
  drivers: { title: 'Quản lý tài xế', subtitle: 'Theo dõi đội ngũ tài xế, hiệu suất & bằng lái' },
  vehicles: { title: 'Quản lý phương tiện', subtitle: 'Đội xe vận tải, tải trọng khai thác & lịch bảo trì' },
  warehouses: { title: 'Quản lý kho hàng', subtitle: 'Công suất lưu trữ, nhập xuất & luân chuyển kiện hàng' },
  calculator: { title: 'Tính phí vận chuyển', subtitle: 'Công cụ ước tính cước & cấu hình bảng giá dịch vụ' },
  analytics: { title: 'Thống kê doanh thu', subtitle: 'Báo cáo tài chính, tuyến trọng điểm & đối soát COD' },
};

export function TopBar({
  activePage,
  onOpenMobileMenu,
  onQuickSearch,
  onNavigate,
  notifications,
  onClearNotifications,
  onExportBackup,
  onImportBackup,
  onRequestReset,
}: {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onQuickSearch: (query: string) => void;
  onNavigate: (page: PageId) => void;
  notifications: LiveNotification[];
  onClearNotifications: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRequestReset: () => void;
}) {
  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (dataRef.current && !dataRef.current.contains(e.target as Node)) {
        setDataOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const meta = PAGE_TITLES[activePage];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      onQuickSearch(searchValue.trim());
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Mở menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 truncate">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Quick lookup search */}
        <form onSubmit={handleSearch} className="hidden md:flex items-center relative w-56 lg:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Tra cứu nhanh mã SLX-..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </form>

        {/* localStorage Data Menu */}
        <div className="relative" ref={dataRef}>
          <button
            type="button"
            onClick={() => setDataOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 sm:px-3 py-1.5 text-[11px] font-bold text-emerald-700 transition-colors"
            title="Quản lý dữ liệu lưu trữ trên trình duyệt (localStorage)"
          >
            <Database className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lưu localStorage</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackup(file);
                e.target.value = '';
              }
            }}
          />

          {dataOpen && (
            <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden z-40">
              <div className="px-4 py-2.5 border-b border-slate-100 bg-brand-50/50">
                <p className="text-xs font-bold text-slate-900">Quản lý dữ liệu trình duyệt</p>
                <p className="text-[11px] text-slate-500">Tự động lưu mỗi thay đổi vào localStorage</p>
              </div>
              <div className="p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setDataOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 transition-colors text-left"
                >
                  <Download className="h-4 w-4 text-brand-600" />
                  Sao lưu dữ liệu (Xuất JSON)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDataOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 transition-colors text-left"
                >
                  <Upload className="h-4 w-4 text-sky-600" />
                  Khôi phục từ tệp JSON
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setDataOpen(false);
                    onRequestReset();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                >
                  <RotateCcw className="h-4 w-4" />
                  Khôi phục dữ liệu mẫu
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
            aria-label="Thông báo"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
                {Math.min(notifications.length, 9)}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden z-40">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-brand-50/50">
                <p className="text-xs font-bold text-slate-900">Hoạt động gần đây</p>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Xóa tất cả
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-400">
                    Chưa có cập nhật mới trong phiên này.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="px-4 py-3 hover:bg-slate-50 transition-colors">
                      <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{formatRelativeTime(n.time)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Tablet Quick Add */}
        {activePage !== 'create-order' && (
          <button
            type="button"
            onClick={() => onNavigate('create-order')}
            className="hidden sm:inline-flex lg:hidden btn-primary py-2 px-3 text-xs"
          >
            <Plus className="h-4 w-4" /> Tạo đơn
          </button>
        )}
      </div>
    </header>
  );
}
