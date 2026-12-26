import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Radio,
  Search,
  Users,
  UserCheck,
  Truck,
  Warehouse,
  Calculator,
  BarChart3,
  X,
  ShieldCheck,
} from 'lucide-react';
import type { PageId } from '../../types/logistics';

interface NavGroup {
  title: string;
  items: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard; badge?: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Vận hành',
    items: [
      { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
      { id: 'orders', label: 'Quản lý đơn hàng', icon: Package },
      { id: 'create-order', label: 'Tạo đơn hàng', icon: PlusCircle },
      { id: 'tracking', label: 'Theo dõi trực tiếp', icon: Radio, badge: 'LIVE' },
      { id: 'lookup', label: 'Tra cứu vận đơn', icon: Search },
    ],
  },
  {
    title: 'Nguồn lực & Kho',
    items: [
      { id: 'contacts', label: 'Người gửi & nhận', icon: Users },
      { id: 'drivers', label: 'Quản lý tài xế', icon: UserCheck },
      { id: 'vehicles', label: 'Quản lý phương tiện', icon: Truck },
      { id: 'warehouses', label: 'Quản lý kho hàng', icon: Warehouse },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { id: 'calculator', label: 'Tính phí vận chuyển', icon: Calculator },
      { id: 'analytics', label: 'Thống kê doanh thu', icon: BarChart3 },
    ],
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  activeOrderCount,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeOrderCount: number;
}) {
  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/80">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-blue">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[15px] font-extrabold tracking-tight text-slate-900 leading-none">
              Swift<span className="text-brand-700">Logix</span>
            </p>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
              Logistics Hub VN
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="px-4 pt-4 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('create-order');
            onCloseMobile();
          }}
          className="btn-primary w-full py-2.5"
        >
          <PlusCircle className="h-4 w-4" />
          Tạo đơn hàng mới
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all ${
                      active
                        ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? 'text-brand-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.badge === 'LIVE' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        LIVE
                      </span>
                    )}
                    {item.id === 'orders' && activeOrderCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          active ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {activeOrderCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Trust Badge */}
      <div className="p-3.5 m-3 rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 text-white shrink-0">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-sky-300 shrink-0" />
          <p className="text-xs font-bold">Vận hành an toàn 24/7</p>
        </div>
        <p className="text-[11px] text-blue-100/90 mt-1 leading-relaxed">
          Bảo hiểm hàng hóa 100% giá trị khai báo & giám sát GPS thời gian thực.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[260px] lg:flex-col">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
