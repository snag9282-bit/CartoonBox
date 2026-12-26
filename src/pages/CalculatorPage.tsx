import { useMemo, useState } from 'react';
import {
  Calculator,
  Clock,
  ArrowRight,
  Package,
  AlertTriangle,
  Settings,
  Save,
  MapPin,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { VIETNAM_PROVINCES } from '../services/geo';
import { calculateAllComparisons, calculateShippingFee } from '../services/pricing';
import type { CreateOrderPrefill, ServiceType, ShippingRate } from '../types/logistics';
import { formatVND } from '../utils/format';

export function CalculatorPage({
  onCreateOrderFromQuote,
  onToast,
}: {
  onCreateOrderFromQuote: (prefill: CreateOrderPrefill) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { rates, updateShippingRate } = useLogistics();
  const [tab, setTab] = useState<'calc' | 'rates'>('calc');

  const [fromProv, setFromProv] = useState('TP. Hồ Chí Minh');
  const [toProv, setToProv] = useState('Hà Nội');
  const [weightKg, setWeightKg] = useState(3.5);
  const [lengthCm, setLengthCm] = useState(35);
  const [widthCm, setWidthCm] = useState(25);
  const [heightCm, setHeightCm] = useState(20);
  const [codAmount, setCodAmount] = useState(2500000);
  const [declaredValue, setDeclaredValue] = useState(3000000);
  const [fragile, setFragile] = useState(false);
  const [serviceType, setServiceType] = useState<ServiceType>('express');

  const [draftRates, setDraftRates] = useState<ShippingRate[]>(rates);

  const activeRate = useMemo(
    () => rates.find((r) => r.service_type === serviceType) ?? rates[0],
    [rates, serviceType],
  );

  const quote = useMemo(
    () =>
      activeRate
        ? calculateShippingFee(
            {
              from_province: fromProv,
              to_province: toProv,
              weight_kg: Number(weightKg) || 0.5,
              length_cm: Number(lengthCm) || 0,
              width_cm: Number(widthCm) || 0,
              height_cm: Number(heightCm) || 0,
              cod_amount: Number(codAmount) || 0,
              declared_value: Number(declaredValue) || 0,
              fragile,
              service_type: serviceType,
            },
            activeRate,
          )
        : null,
    [activeRate, fromProv, toProv, weightKg, lengthCm, widthCm, heightCm, codAmount, declaredValue, fragile, serviceType],
  );

  const comparisons = useMemo(
    () =>
      calculateAllComparisons(
        {
          from_province: fromProv,
          to_province: toProv,
          weight_kg: Number(weightKg) || 0.5,
          length_cm: Number(lengthCm) || 0,
          width_cm: Number(widthCm) || 0,
          height_cm: Number(heightCm) || 0,
          cod_amount: Number(codAmount) || 0,
          declared_value: Number(declaredValue) || 0,
          fragile,
        },
        rates,
      ),
    [rates, fromProv, toProv, weightKg, lengthCm, widthCm, heightCm, codAmount, declaredValue, fragile],
  );

  const handleOpenRatesTab = () => {
    setDraftRates(rates);
    setTab('rates');
  };

  const handleRateChange = (st: ServiceType, field: keyof ShippingRate, value: number) => {
    setDraftRates((prev) =>
      prev.map((r) => (r.service_type === st ? { ...r, [field]: value } : r)),
    );
  };

  const handleSaveRate = (rate: ShippingRate) => {
    updateShippingRate(rate.service_type, rate);
    onToast('success', 'Đã lưu bảng giá cước', `Gói dịch vụ: ${rate.label} (lưu localStorage)`);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('calc')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            tab === 'calc' ? 'bg-brand-700 text-white shadow-blue' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Calculator className="h-4 w-4" /> Công cụ tính phí vận chuyển
        </button>
        <button
          type="button"
          onClick={handleOpenRatesTab}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            tab === 'rates' ? 'bg-brand-700 text-white shadow-blue' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Settings className="h-4 w-4" /> Cấu hình bảng giá cước
        </button>
      </div>

      {tab === 'calc' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-5">
            <div className="card p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                Thông số kiện hàng &amp; tuyến đường
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="label-text">Tỉnh / Thành gửi hàng</label>
                  <select value={fromProv} onChange={(e) => setFromProv(e.target.value)} className="input-field">
                    {VIETNAM_PROVINCES.map((p) => (
                      <option key={p.code} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Tỉnh / Thành nhận hàng</label>
                  <select value={toProv} onChange={(e) => setToProv(e.target.value)} className="input-field">
                    {VIETNAM_PROVINCES.map((p) => (
                      <option key={p.code} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="label-text">Khối lượng (kg)</label>
                  <input type="number" min="0.1" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Dài (cm)</label>
                  <input type="number" min="0" value={lengthCm} onChange={(e) => setLengthCm(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Rộng (cm)</label>
                  <input type="number" min="0" value={widthCm} onChange={(e) => setWidthCm(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Cao (cm)</label>
                  <input type="number" min="0" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
              </div>

              <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3 text-xs text-brand-900">
                Công thức khối lượng quy đổi hàng cồng kềnh: <strong>(Dài × Rộng × Cao) / 5.000</strong>.
                {quote && (
                  <span className="ml-1">
                    Hiện tại: thực tế <strong>{quote.actual_weight_kg} kg</strong> | quy đổi{' '}
                    <strong>{quote.volumetric_weight_kg} kg</strong> → tính cước theo{' '}
                    <strong className="text-brand-700">{quote.chargeable_weight_kg} kg</strong>.
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="label-text">Tiền thu hộ COD (VNĐ)</label>
                  <input type="number" min="0" step="100000" value={codAmount} onChange={(e) => setCodAmount(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Giá trị khai báo / bảo hiểm (VNĐ)</label>
                  <input type="number" min="0" step="500000" value={declaredValue} onChange={(e) => setDeclaredValue(Number(e.target.value))} className="input-field tabular-nums" />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs font-semibold text-amber-800 cursor-pointer">
                <input type="checkbox" checked={fragile} onChange={(e) => setFragile(e.target.checked)} className="rounded border-amber-300 text-amber-600" />
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Hàng dễ vỡ / cần đóng gói chống sốc
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {comparisons.map((item) => {
                const active = serviceType === item.service_type;
                return (
                  <button
                    key={item.service_type}
                    type="button"
                    onClick={() => setServiceType(item.service_type)}
                    className={`card p-4 text-left transition-all ${
                      active ? 'border-brand-600 bg-brand-50/60 ring-2 ring-brand-500/20' : 'hover:border-brand-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-extrabold ${active ? 'text-brand-800' : 'text-slate-900'}`}>
                          {item.service_label}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {item.eta_text}
                        </p>
                      </div>
                      <p className="text-base font-extrabold text-brand-700 tabular-nums">
                        {formatVND(item.total_fee)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-5">
            <div className="card p-5 xl:sticky xl:top-20 space-y-4">
              <div className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                  Tổng cước dự kiến (đã bao gồm VAT 8%)
                </p>
                <p className="text-3xl font-extrabold tabular-nums mt-1.5">
                  {quote ? formatVND(quote.total_fee) : '—'}
                </p>
                {quote && (
                  <p className="text-xs text-blue-100 mt-2 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-sky-300" />
                    {fromProv.split('(')[0].trim()} → {toProv.split('(')[0].trim()} (~{quote.distance_km} km • {quote.zone_label})
                  </p>
                )}
              </div>

              {quote && (
                <div className="space-y-2.5 text-xs px-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Gói dịch vụ</span>
                    <span className="font-bold text-slate-900">{quote.service_label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Thời gian giao dự kiến</span>
                    <span className="font-bold text-emerald-700">{quote.eta_text}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cước cơ bản (2 kg đầu)</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.base_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phụ phí khối lượng vượt mức</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.extra_weight_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phí thu hộ COD</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.cod_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phí bảo hiểm hàng hóa</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.insurance_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phụ phí hàng dễ vỡ</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.fragile_fee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-500">Tạm tính chưa VAT</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Thuế GTGT (VAT 8%)</span>
                    <span className="font-semibold tabular-nums">{formatVND(quote.vat)}</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  onCreateOrderFromQuote({
                    sender: { province: fromProv },
                    receiver: { province: toProv },
                    service_type: serviceType,
                    weight_kg: weightKg,
                    length_cm: lengthCm,
                    width_cm: widthCm,
                    height_cm: heightCm,
                    cod_amount: codAmount,
                    declared_value: declaredValue,
                    fragile,
                  })
                }
                className="btn-primary w-full py-3 text-sm"
              >
                <Package className="h-4 w-4" />
                Tạo đơn hàng với thông số này
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {draftRates.map((r) => (
            <div key={r.service_type} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{r.label}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>
                </div>
                <button type="button" onClick={() => handleSaveRate(r)} className="btn-primary py-1.5 px-3 text-xs shrink-0">
                  <Save className="h-3.5 w-3.5" /> Lưu
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="label-text">Nội tỉnh (VNĐ)</label>
                  <input type="number" value={r.base_same_province} onChange={(e) => handleRateChange(r.service_type, 'base_same_province', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Liên tỉnh cùng miền (VNĐ)</label>
                  <input type="number" value={r.base_same_region} onChange={(e) => handleRateChange(r.service_type, 'base_same_region', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Liên miền (VNĐ)</label>
                  <input type="number" value={r.base_cross_region} onChange={(e) => handleRateChange(r.service_type, 'base_cross_region', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Phụ phí mỗi kg vượt (VNĐ)</label>
                  <input type="number" value={r.per_kg_fee} onChange={(e) => handleRateChange(r.service_type, 'per_kg_fee', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Phí COD (%)</label>
                  <input type="number" step="0.1" value={r.cod_rate_pct} onChange={(e) => handleRateChange(r.service_type, 'cod_rate_pct', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
                <div>
                  <label className="label-text">Phụ phí dễ vỡ (VNĐ)</label>
                  <input type="number" value={r.fragile_fee} onChange={(e) => handleRateChange(r.service_type, 'fragile_fee', Number(e.target.value))} className="input-field py-2 tabular-nums" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
