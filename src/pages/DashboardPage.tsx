import {
  Package,
  Truck,
  CheckCircle2,
  Wallet,
  Banknote,
  PlusCircle,
  Calculator,
  Radio,
  ArrowRight,
  Warehouse as WarehouseIcon,
  UserCheck,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useLogistics } from '../context/LogisticsContext';
import type { Order, PageId } from '../types/logistics';
import {
  formatCompactVND,
  formatRelativeTime,
  formatVND,
  ORDER_STATUS_META,
} from '../utils/format';
import { StatusBadge, ServiceBadge } from '../components/common/StatusBadge';

export function DashboardPage({
  onNavigate,
  onOpenOrder,
}: {
  onNavigate: (page: PageId) => void;
  onOpenOrder: (order: Order) => void;
}) {
  const { dashboard } = useLogistics();
  const { kpis, daily_trend, status_breakdown, recent_orders, warehouses } = dashboard;
  const totalOrders = Math.max(1, kpis.total_orders);

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-up">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-800 via-brand-700 to-blue-600 p-5 sm:p-6 text-white shadow-blue">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-20 bottom-0 h-32 w-32 rounded-full bg-sky-300/20 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-blue-50 backdrop-blur-sm">
              <TrendingUp className="h-3.5 w-3.5 text-sky-300" />
              Trung tâm điều hành Logistics toàn quốc
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-2.5">
              Hệ thống vận hành ổn định &amp; sẵn sàng điều phối
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-2xl">
              Hiện có <strong className="text-white">{kpis.in_transit_orders + kpis.out_for_delivery_orders}</strong> đơn hàng đang di chuyển trên tuyến,{' '}
              <strong className="text-white">{kpis.available_drivers}</strong> tài xế và{' '}
              <strong className="text-white">{kpis.available_vehicles}</strong> phương tiện sẵn sàng nhận lệnh.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('create-order')}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-700 hover:bg-blue-50 font-bold text-xs sm:text-sm px-4 py-2.5 shadow-sm transition-all"
            >
              <PlusCircle className="h-4 w-4" /> Tạo đơn hàng
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs sm:text-sm px-4 py-2.5 backdrop-blur-sm transition-all"
            >
              <Radio className="h-4 w-4" /> Theo dõi GPS
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs sm:text-sm px-4 py-2.5 backdrop-blur-sm transition-all"
            >
              <Calculator className="h-4 w-4" /> Tính cước
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {[
          {
            label: 'Tổng đơn hàng',
            value: kpis.total_orders.toLocaleString('vi-VN'),
            sub: `${kpis.pending_orders} đơn chờ lấy`,
            icon: Package,
            color: 'bg-brand-50 text-brand-700',
            onClick: () => onNavigate('orders'),
          },
          {
            label: 'Đang vận chuyển',
            value: String(kpis.in_transit_orders + kpis.out_for_delivery_orders),
            sub: `${kpis.out_for_delivery_orders} đang phát hàng`,
            icon: Truck,
            color: 'bg-sky-50 text-sky-600',
            onClick: () => onNavigate('tracking'),
          },
          {
            label: 'Giao thành công',
            value: `${kpis.delivery_success_rate}%`,
            sub: `${kpis.delivered_orders} đơn hoàn tất`,
            icon: CheckCircle2,
            color: 'bg-emerald-50 text-emerald-600',
            onClick: () => onNavigate('orders'),
          },
          {
            label: 'Doanh thu cước',
            value: formatCompactVND(kpis.total_revenue),
            sub: formatVND(kpis.total_revenue),
            icon: Wallet,
            color: 'bg-indigo-50 text-indigo-600',
            onClick: () => onNavigate('analytics'),
          },
          {
            label: 'COD đang thu hộ',
            value: formatCompactVND(kpis.pending_cod),
            sub: `Tổng COD: ${formatCompactVND(kpis.total_cod)}`,
            icon: Banknote,
            color: 'bg-amber-50 text-amber-600',
            onClick: () => onNavigate('analytics'),
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="card p-4 text-left hover:shadow-card-hover hover:border-brand-200 transition-all group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${card.color} shrink-0`}>
                  <Icon className="h-[18px] w-[18px]" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2.5 tabular-nums group-hover:text-brand-700 transition-colors">
                {card.value}
              </p>
              <p className="text-[11px] text-slate-500 mt-1 truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Doanh thu &amp; sản lượng đơn hàng (14 ngày gần nhất)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tự động đồng bộ từ dữ liệu lưu trong trình duyệt
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              Chi tiết <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily_trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactVND(v)}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) =>
                    name === 'revenue' ? [formatVND(value), 'Doanh thu'] : [`${value} đơn`, 'Số đơn']
                  }
                />
                <Bar yAxisId="right" dataKey="orders" fill="#BFDBFE" radius={[6, 6, 0, 0]} maxBarSize={22} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0052CC"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="card p-5 flex flex-col">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">Phân bổ trạng thái đơn hàng</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Tổng cộng {kpis.total_orders} vận đơn</p>
          <div className="space-y-3.5 flex-1">
            {(['pending', 'picked_up', 'in_warehouse', 'in_transit', 'out_for_delivery', 'delivered', 'failed'] as const).map(
              (st) => {
                const count = status_breakdown.find((x) => x.status === st)?.count ?? 0;
                const pct = Math.round((count / totalOrders) * 100);
                const meta = ORDER_STATUS_META[st];
                return (
                  <div key={st}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700 inline-flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {count} <span className="text-slate-400 font-medium">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: meta.barColor }}
                      />
                    </div>
                  </div>
                );
              },
            )}
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-brand-50/70 p-2.5">
              <p className="text-[11px] font-semibold text-brand-700 flex items-center justify-center gap-1">
                <UserCheck className="h-3.5 w-3.5" /> Tài xế hoạt động
              </p>
              <p className="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                {kpis.active_drivers}/{kpis.total_drivers}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <p className="text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1">
                <WarehouseIcon className="h-3.5 w-3.5" /> Lấp đầy kho
              </p>
              <p className="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                {kpis.warehouse_utilization}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Orders & Warehouse Status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card xl:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Đơn hàng cập nhật gần đây</h3>
              <p className="text-xs text-slate-500">Nhấn vào vận đơn để xem hành trình &amp; điều phối</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="btn-soft py-1.5 px-3 text-xs"
            >
              Xem tất cả
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Mã vận đơn</th>
                  <th className="py-2.5 px-4">Hành trình</th>
                  <th className="py-2.5 px-4">Dịch vụ</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                  <th className="py-2.5 px-4 text-right">Tổng cước</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recent_orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onOpenOrder(order)}
                    className="hover:bg-brand-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-mono text-xs font-bold text-brand-700">{order.tracking_code}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatRelativeTime(order.updated_at)}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-semibold text-slate-800 truncate max-w-[210px]">
                        {order.sender_province.split('(')[0].trim()} → {order.receiver_province.split('(')[0].trim()}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[210px]">{order.item_name}</p>
                    </td>
                    <td className="py-3 px-4">
                      <ServiceBadge service={order.service_type} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={order.status} short />
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-xs text-slate-900 tabular-nums whitespace-nowrap">
                      {formatVND(order.total_fee)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Warehouses snapshot */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Tình trạng hệ thống kho</h3>
              <p className="text-xs text-slate-500">{warehouses.length} trung tâm phân loại</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('warehouses')}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Quản lý
            </button>
          </div>
          <div className="space-y-4">
            {warehouses.map((wh) => {
              const pct = Math.min(100, Math.round((wh.current_load / Math.max(1, wh.capacity_units)) * 100));
              const barCls =
                pct >= 90 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-brand-600';
              return (
                <div key={wh.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{wh.name}</p>
                      <p className="text-[11px] text-slate-400">{wh.code} • {wh.province}</p>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${
                        pct >= 90 ? 'text-rose-600' : pct >= 75 ? 'text-amber-600' : 'text-brand-700'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${barCls}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
