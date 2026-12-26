import { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Banknote,
  TrendingUp,
  Download,
  Package,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  BarChart,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useLogistics } from '../context/LogisticsContext';
import { exportToCsv, formatCompactVND, formatVND } from '../utils/format';

const PIE_COLORS = ['#0052CC', '#3B82F6', '#0EA5E9', '#6366F1'];

function formatRouteShort(route: string): string {
  return route
    .replace(/TP\.\s*Hồ Chí Minh/g, 'TP.HCM')
    .replace(/Bà Rịa\s*-\s*Vũng Tàu/g, 'Vũng Tàu')
    .replace(/Thừa Thiên Huế/g, 'Huế')
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

export function AnalyticsPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { getAnalytics } = useLogistics();
  const [range, setRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [service, setService] = useState('all');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const data = useMemo(() => getAnalytics(range, service), [getAnalytics, range, service]);
  const { summary, daily, by_service, top_routes, top_customers, top_drivers } = data;
  const routeChartData = useMemo(
    () => top_routes.map((r) => ({ ...r, shortRoute: formatRouteShort(r.route) })),
    [top_routes],
  );

  const handleExport = () => {
    exportToCsv(
      `bao-cao-doanh-thu-swiftlogix-${range}.csv`,
      ['Ngày', 'Số đơn', 'Đã giao', 'Doanh thu cước (VNĐ)', 'Tổng COD (VNĐ)'],
      daily.map((d) => [d.date, d.orders, d.delivered, d.revenue, d.cod]),
    );
    onToast('info', 'Đã xuất báo cáo doanh thu CSV');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: '7d', label: '7 ngày' },
            { id: '30d', label: '30 ngày' },
            { id: '90d', label: '90 ngày' },
            { id: 'all', label: 'Tất cả' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRange(t.id as typeof range)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                range === t.id ? 'bg-brand-700 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <select value={service} onChange={(e) => setService(e.target.value)} className="input-field w-full sm:w-auto min-w-0 py-2 text-xs font-semibold">
            <option value="all">Tất cả dịch vụ</option>
            <option value="standard">Tiêu chuẩn</option>
            <option value="express">Giao nhanh</option>
            <option value="same_day">Hỏa tốc</option>
            <option value="freight">Hàng nặng</option>
          </select>
          <button type="button" onClick={handleExport} className="btn-secondary w-full sm:w-auto py-2 px-3.5 text-xs">
            <Download className="h-3.5 w-3.5" /> Xuất báo cáo CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {[
          { label: 'Tổng doanh thu cước', val: formatCompactVND(summary.total_revenue), sub: formatVND(summary.total_revenue), icon: Wallet, cls: 'bg-brand-50 text-brand-700' },
          { label: 'Doanh thu đã hoàn tất', val: formatCompactVND(summary.completed_revenue), sub: `${summary.delivered_orders} đơn đã giao`, icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
          { label: 'Tổng tiền COD', val: formatCompactVND(summary.total_cod), sub: formatVND(summary.total_cod), icon: Banknote, cls: 'bg-amber-50 text-amber-600' },
          { label: 'Giá trị đơn TB (AOV)', val: formatCompactVND(summary.avg_order_value), sub: formatVND(summary.avg_order_value), icon: TrendingUp, cls: 'bg-sky-50 text-sky-600' },
          { label: 'Tổng sản lượng', val: `${summary.total_orders}`, sub: `${summary.total_weight_kg} kg • ${summary.success_rate}% thành công`, icon: Package, cls: 'bg-indigo-50 text-indigo-600' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">{k.label}</span>
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${k.cls}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2 tabular-nums">{k.val}</p>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">Biểu đồ doanh thu &amp; số lượng đơn hàng</h3>
          <p className="text-xs text-slate-500 mb-4">Cước vận chuyển và sản lượng đơn theo từng ngày</p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="anaRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0052CC" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0052CC" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompactVND(v)} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  formatter={(value: number, name: string) =>
                    name === 'revenue' ? [formatVND(value), 'Doanh thu'] : [`${value} đơn`, 'Số đơn']
                  }
                />
                <Legend formatter={(v) => (v === 'revenue' ? 'Doanh thu cước' : 'Số đơn hàng')} wrapperStyle={{ fontSize: '12px' }} />
                <Bar yAxisId="right" dataKey="orders" fill="#BFDBFE" radius={[5, 5, 0, 0]} maxBarSize={20} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#0052CC" strokeWidth={2.5} fill="url(#anaRevGrad)" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">Cơ cấu doanh thu theo dịch vụ</h3>
          <p className="text-xs text-slate-500 mb-3">Tỷ trọng đóng góp từng gói cước</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={by_service} dataKey="revenue" nameKey="label" cx="50%" cy="50%" innerRadius={56} outerRadius={84} paddingAngle={3}>
                  {by_service.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatVND(value)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {by_service.map((s, idx) => (
              <div key={s.service_type} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  {s.label} ({s.orders} đơn)
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{formatVND(s.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">Top tuyến vận chuyển doanh thu cao nhất</h3>
        <p className="text-xs text-slate-500 mb-4">Các trục vận tải trọng điểm đóng góp doanh thu lớn</p>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={routeChartData}
              layout="vertical"
              margin={{ top: 0, right: isMobile ? 12 : 20, left: isMobile ? 4 : 12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => formatCompactVND(v)} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="shortRoute"
                width={isMobile ? 118 : 185}
                tick={{ fontSize: isMobile ? 10 : 11, fill: '#334155', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [formatVND(value), 'Doanh thu']}
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.route ?? _label}
              />
              <Bar dataKey="revenue" fill="#2563EB" radius={[0, 8, 8, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Top khách hàng đóng góp doanh thu</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-4">Khách hàng</th>
                  <th className="py-2.5 px-4 text-center">Số đơn</th>
                  <th className="py-2.5 px-4 text-right">Tổng COD</th>
                  <th className="py-2.5 px-4 text-right">Doanh thu cước</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {top_customers.map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-400">{c.province} • {c.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-center font-bold tabular-nums">{c.orders}</td>
                    <td className="py-3 px-4 text-right text-amber-700 font-semibold tabular-nums">{formatVND(c.cod)}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-brand-700 tabular-nums">{formatVND(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Bảng xếp hạng hiệu suất tài xế</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-4">Tài xế</th>
                  <th className="py-2.5 px-4 text-center">Đơn giao</th>
                  <th className="py-2.5 px-4 text-center">Đánh giá</th>
                  <th className="py-2.5 px-4 text-right">Doanh thu tuyến</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {top_drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{d.name}</p>
                      <p className="text-[11px] text-slate-400">{d.code} • {d.region}</p>
                    </td>
                    <td className="py-3 px-4 text-center font-bold tabular-nums">
                      {d.delivered}/{d.orders}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {d.rating.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-brand-700 tabular-nums">{formatVND(d.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
