import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Truck,
  Phone,
  Package,
  Printer,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import type { Order } from '../types/logistics';
import {
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
  ORDER_STEPS,
  SERVICE_TYPE_META,
} from '../utils/format';
import { StatusBadge, ServiceBadge } from '../components/common/StatusBadge';

export function LookupPage({
  initialQuery,
  onClearInitialQuery,
  onPrintOrder,
}: {
  initialQuery?: string;
  onClearInitialQuery?: () => void;
  onPrintOrder: (order: Order) => void;
}) {
  const { orders, lookupOrders } = useLogistics();
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);

  const samples = useMemo(() => orders.slice(0, 5), [orders]);

  const runSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setSearched(false);
      return;
    }
    setSearched(true);
    setResults(lookupOrders(trimmed));
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setSearched(true);
      setResults(lookupOrders(initialQuery));
      onClearInitialQuery?.();
    }
  }, [initialQuery, lookupOrders, onClearInitialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-5xl mx-auto">
      {/* Hero Lookup Box */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-blue-600 p-6 sm:p-8 text-white shadow-blue">
        <div className="absolute -right-10 -bottom-10 h-52 w-52 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Tra cứu hành trình vận đơn nhanh chóng
          </h2>
          <p className="text-xs sm:text-sm text-blue-100 mt-1.5">
            Nhập một hoặc nhiều mã vận đơn (cách nhau bởi dấu phẩy), hoặc số điện thoại người gửi / người nhận.
          </p>
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="VD: SLX-20261225-A102 hoặc 0903 111 222"
                className="w-full rounded-xl bg-white pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-white/30"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 transition-all shrink-0"
            >
              Tra cứu ngay
            </button>
          </form>

          {samples.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-blue-200 font-medium">Mã mẫu:</span>
              {samples.map((s) => (
                <button
                  key={s.tracking_code}
                  type="button"
                  onClick={() => {
                    setQuery(s.tracking_code);
                    runSearch(s.tracking_code);
                  }}
                  className="rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 font-mono text-[11px] font-semibold text-white transition-colors"
                >
                  {s.tracking_code}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Empty Result */}
      {searched && results.length === 0 && (
        <div className="card p-10 text-center space-y-2">
          <AlertCircle className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            Không tìm thấy vận đơn nào khớp với &ldquo;{query}&rdquo;
          </p>
          <p className="text-xs text-slate-500">
            Vui lòng kiểm tra lại mã vận đơn (bắt đầu bằng SLX-...) hoặc số điện thoại liên hệ.
          </p>
        </div>
      )}

      {/* Results */}
      <div className="space-y-5">
        {results.map((order) => {
          const curStep = ORDER_STATUS_META[order.status]?.stepIndex ?? -1;
          return (
            <div key={order.id} className="card overflow-hidden">
              <div className="px-5 py-4 bg-gradient-to-r from-brand-50 to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-brand-800">
                      {order.tracking_code}
                    </span>
                    <StatusBadge status={order.status} />
                    <ServiceBadge service={order.service_type} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <span>{order.sender_province}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-brand-500" />
                    <strong className="text-slate-800">{order.receiver_province}</strong>
                    <span className="text-slate-300">•</span>
                    <span>{order.distance_km} km</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPrintOrder(order)}
                  className="btn-secondary py-2 px-3.5 text-xs self-start sm:self-center"
                >
                  <Printer className="h-4 w-4" /> In phiếu vận đơn
                </button>
              </div>

              <div className="p-5 space-y-5">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {ORDER_STEPS.map((st, idx) => {
                    const done = curStep >= idx;
                    const current = curStep === idx;
                    return (
                      <div key={st.status} className="flex flex-col items-center text-center">
                        <div
                          className={`h-8 w-8 rounded-full flex items-center justify-center mb-1.5 transition-all ${
                            current
                              ? 'bg-brand-700 text-white ring-4 ring-brand-100'
                              : done
                                ? 'bg-brand-600 text-white'
                                : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <p className={`text-[11px] font-semibold ${done ? 'text-brand-800' : 'text-slate-400'}`}>
                          {st.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1">
                    <p className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Thông tin hàng hóa</p>
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-brand-600" /> {order.item_name}
                    </p>
                    <p className="text-slate-600">
                      Khối lượng: <strong>{order.chargeable_weight_kg} kg</strong> • {SERVICE_TYPE_META[order.service_type]?.label}
                    </p>
                    <p className="text-slate-600">
                      Tổng cước: <strong className="text-brand-700">{formatVND(order.total_fee)}</strong>
                      {order.cod_amount > 0 && ` • COD: ${formatVND(order.cod_amount)}`}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1">
                    <p className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Người nhận</p>
                    <p className="font-bold text-slate-900">{order.receiver_name}</p>
                    <p className="text-slate-600 flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" /> {order.receiver_phone}
                    </p>
                    <p className="text-slate-600 line-clamp-2">{order.receiver_address}, {order.receiver_province}</p>
                  </div>
                  <div className="rounded-xl bg-brand-50/60 border border-brand-100 p-3.5 text-xs space-y-1">
                    <p className="font-bold text-brand-700 uppercase text-[10px] tracking-wider">Đơn vị vận chuyển</p>
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-brand-700" />
                      {order.driver_name || 'Đang điều phối tài xế'}
                    </p>
                    {order.vehicle_plate && (
                      <p className="text-slate-600 font-mono">Xe: {order.vehicle_plate}</p>
                    )}
                    <p className="text-slate-600 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-brand-600" /> {order.current_location}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-brand-600" /> Chi tiết hành trình
                  </h4>
                  <div className="space-y-3 border-l-2 border-brand-100 pl-4 ml-1.5">
                    {(order.events ?? []).map((ev, idx) => (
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
                        <p className="text-[11px] text-slate-400 mt-0.5">{ev.location}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
