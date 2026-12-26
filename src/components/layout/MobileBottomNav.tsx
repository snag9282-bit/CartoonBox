import { LayoutDashboard, Package, Plus, Radio, Menu } from 'lucide-react';
import type { PageId } from '../../types/logistics';

export function MobileBottomNav({
  activePage,
  onNavigate,
  onOpenMenu,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenMenu: () => void;
}) {
  const navBtn = (id: PageId, label: string, Icon: typeof LayoutDashboard) => {
    const active = activePage === id;
    return (
      <button
        type="button"
        onClick={() => onNavigate(id)}
        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition-colors ${
          active ? 'text-brand-700' : 'text-slate-500'
        }`}
      >
        <Icon className="h-5 w-5" />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 items-center h-16">
        {navBtn('dashboard', 'Tổng quan', LayoutDashboard)}
        {navBtn('orders', 'Đơn hàng', Package)}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('create-order')}
            className="-mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-blue ring-4 ring-white active:scale-95 transition-transform"
            aria-label="Tạo đơn hàng"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>
        {navBtn('tracking', 'Theo dõi', Radio)}
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold text-slate-500"
        >
          <Menu className="h-5 w-5" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
