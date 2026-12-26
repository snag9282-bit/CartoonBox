import { useEffect, useMemo, useState } from 'react';
import {
  Package,
  Truck,
  CheckCircle2,
  Printer,
  Radio,
  Plus,
  ShieldCheck,
  AlertTriangle,
  Clock,
  MapPin,
} from 'lucide-react';
import { useLogistics } from '../context/LogisticsContext';
import { VIETNAM_PROVINCES } from '../services/geo';
import { calculateAllComparisons, calculateShippingFee } from '../services/pricing';
import type { CreateOrderPrefill, Order, ServiceType } from '../types/logistics';
import { formatVND } from '../utils/format';

const CATEGORIES = [
  'Hàng hóa thông thường',
  'Thời trang',
  'Điện tử',
  'Mỹ phẩm',
  'Thực phẩm & Nông sản',
  'Cơ khí & Máy móc',
  'Thiết bị y tế',
  'Văn phòng phẩm',
];

export function CreateOrderPage({
  prefill,
  onClearPrefill,
  onPrintOrder,
  onTrackOrder,
  onToast,
}: {
  prefill?: CreateOrderPrefill | null;
  onClearPrefill?: () => void;
  onPrintOrder: (order: Order) => void;
  onTrackOrder: (order: Order) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}) {
  const { contacts, warehouses, drivers, vehicles, rates, createOrder } = useLogistics();

  const [senderContactId, setSenderContactId] = useState<number | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [senderProvince, setSenderProvince] = useState('TP. Hồ Chí Minh');
  const [saveSender, setSaveSender] = useState(false);

  const [receiverContactId, setReceiverContactId] = useState<number | null>(null);
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');
  const [receiverProvince, setReceiverProvince] = useState('Hà Nội');
  const [saveReceiver, setSaveReceiver] = useState(false);

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Hàng hóa thông thường');
  const [weightKg, setWeightKg] = useState(2);
  const [lengthCm, setLengthCm] = useState(30);
  const [widthCm, setWidthCm] = useState(20);
  const [heightCm, setHeightCm] = useState(15);
  const [declaredValue, setDeclaredValue] = useState(1000000);
  const [codAmount, setCodAmount] = useState(0);
  const [fragile, setFragile] = useState(false);
  const [payer, setPayer] = useState<'sender' | 'receiver'>('sender');
  const [serviceType, setServiceType] = useState<ServiceType>('express');

  const [warehouseId, setWarehouseId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [notes, setNotes] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.sender) {
      setSenderContactId(prefill.sender.id ?? null);
      setSenderName(prefill.sender.name ?? '');
      setSenderPhone(prefill.sender.phone ?? '');
      setSenderAddress(prefill.sender.address ?? '');
      if (prefill.sender.province) setSenderProvince(prefill.sender.province);
    }
    if (prefill.receiver) {
      setReceiverContactId(prefill.receiver.id ?? null);
      setReceiverName(prefill.receiver.name ?? '');
      setReceiverPhone(prefill.receiver.phone ?? '');
      setReceiverAddress(prefill.receiver.address ?? '');
      if (prefill.receiver.province) setReceiverProvince(prefill.receiver.province);
    }
    if (prefill.service_type) setServiceType(prefill.service_type);
    if (prefill.weight_kg !== undefined) setWeightKg(prefill.weight_kg);
    if (prefill.length_cm !== undefined) setLengthCm(prefill.length_cm);
    if (prefill.width_cm !== undefined) setWidthCm(prefill.width_cm);
    if (prefill.height_cm !== undefined) setHeightCm(prefill.height_cm);
    if (prefill.cod_amount !== undefined) setCodAmount(prefill.cod_amount);
    if (prefill.declared_value !== undefined) setDeclaredValue(prefill.declared_value);
    if (prefill.fragile !== undefined) setFragile(prefill.fragile);
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  const activeRate = useMemo(
    () => rates.find((r) => r.service_type === serviceType) ?? rates[0],
    [rates, serviceType],
  );

  const quote = useMemo(
    () =>
      activeRate
        ? calculateShippingFee(
            {
              from_province: senderProvince,
              to_province: receiverProvince,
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
    [activeRate, senderProvince, receiverProvince, weightKg, lengthCm, widthCm, heightCm, codAmount, declaredValue, fragile, serviceType],
  );

  const comparisons = useMemo(
    () =>
      calculateAllComparisons(
        {
          from_province: senderProvince,
          to_province: receiverProvince,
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
    [rates, senderProvince, receiverProvince, weightKg, lengthCm, widthCm, heightCm, codAmount, declaredValue, fragile],
  );

  const applySenderContact = (idStr: string) => {
    if (!idStr) {
      setSenderContactId(null);
      return;
    }
    const c = contacts.find((x) => x.id === Number(idStr));
    if (c) {
      setSenderContactId(c.id);
      setSenderName(c.name);
      setSenderPhone(c.phone);
      setSenderAddress(c.address);
      setSenderProvince(c.province);
      setSaveSender(false);
    }
  };

  const applyReceiverContact = (idStr: string) => {
    if (!idStr) {
      setReceiverContactId(null);
      return;
    }
    const c = contacts.find((x) => x.id === Number(idStr));
    if (c) {
      setReceiverContactId(c.id);
      setReceiverName(c.name);
      setReceiverPhone(c.phone);
      setReceiverAddress(c.address);
      setReceiverProvince(c.province);
      setSaveReceiver(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const order = createOrder({
        sender_contact_id: senderContactId,
        sender_name: senderName,
        sender_phone: senderPhone,
        sender_address: senderAddress,
        sender_province: senderProvince,
        save_sender: saveSender,
        receiver_contact_id: receiverContactId,
        receiver_name: receiverName,
        receiver_phone: receiverPhone,
        receiver_address: receiverAddress,
        receiver_province: receiverProvince,
        save_receiver: saveReceiver,
        item_name: itemName,
        category,
        weight_kg: Number(weightKg) || 1,
        length_cm: Number(lengthCm) || 0,
        width_cm: Number(widthCm) || 0,
        height_cm: Number(heightCm) || 0,
        declared_value: Number(declaredValue) || 0,
        cod_amount: Number(codAmount) || 0,
        fragile,
        payer,
        service_type: serviceType,
        warehouse_id: warehouseId ? Number(warehouseId) : null,
        driver_id: driverId ? Number(driverId) : null,
        vehicle_id: vehicleId ? Number(vehicleId) : null,
        notes,
      });
      setCreatedOrder(order);
      onToast('success', 'Tạo đơn hàng thành công!', `Mã vận đơn: ${order.tracking_code}`);
    } catch (err) {
      onToast('error', 'Không thể tạo đơn hàng', (err as Error).message);
    }
  };

  const resetForm = () => {
    setCreatedOrder(null);
    setItemName('');
    setNotes('');
    setCodAmount(0);
    setDeclaredValue(1000000);
    setFragile(false);
  };

  if (createdOrder) {
    return (
      <div className="max-w-2xl mx-auto animate-fade-up">
        <div className="card p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Tạo vận đơn thành công!</h2>
            <p className="text-sm text-slate-500 mt-1">
              Đơn hàng đã được lưu vào localStorage và sẵn sàng điều phối.
            </p>
          </div>
          <div className="rounded-2xl bg-brand-50 border border-brand-200 p-4 inline-block min-w-[260px]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">Mã vận đơn</p>
            <p className="font-mono text-2xl font-extrabold text-brand-900 tracking-wider mt-1">
              {createdOrder.tracking_code}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Tổng cước: <strong className="text-brand-700">{formatVND(createdOrder.total_fee)}</strong>
            </p>
          </div>
          <div className="text-left rounded-xl border border-slate-200 p-4 text-xs space-y-1.5 bg-slate-50/60">
            <p><span className="text-slate-500">Hành trình:</span> <strong>{createdOrder.sender_province}</strong> → <strong>{createdOrder.receiver_province}</strong></p>
            <p><span className="text-slate-500">Hàng hóa:</span> <strong>{createdOrder.item_name}</strong> ({createdOrder.chargeable_weight_kg} kg)</p>
            <p><span className="text-slate-500">Người nhận:</span> <strong>{createdOrder.receiver_name}</strong> — {createdOrder.receiver_phone}</p>
            {createdOrder.cod_amount > 0 && (
              <p><span className="text-slate-500">Tiền thu hộ COD:</span> <strong className="text-amber-700">{formatVND(createdOrder.cod_amount)}</strong></p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button type="button" onClick={() => onPrintOrder(createdOrder)} className="btn-primary">
              <Printer className="h-4 w-4" /> In phiếu vận đơn
            </button>
            <button type="button" onClick={() => onTrackOrder(createdOrder)} className="btn-soft">
              <Radio className="h-4 w-4" /> Theo dõi đơn này
            </button>
            <button type="button" onClick={resetForm} className="btn-secondary">
              <Plus className="h-4 w-4" /> Tạo đơn khác
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-5 animate-fade-up">
      {/* Left 2 Columns */}
      <div className="xl:col-span-2 space-y-5">
        {/* Section 1: Sender */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs">1</div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Thông tin Người gửi</h3>
                <p className="text-[11px] text-slate-500">Chọn nhanh từ danh bạ hoặc nhập mới</p>
              </div>
            </div>
            <select value={senderContactId ?? ''} onChange={(e) => applySenderContact(e.target.value)} className="input-field sm:w-64 py-2 text-xs">
              <option value="">-- Chọn từ danh bạ --</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.province.split('(')[0].trim()})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Họ tên / Shop gửi *</label>
              <input required value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="VD: Nguyễn Lan Anh" className="input-field" />
            </div>
            <div>
              <label className="label-text">Số điện thoại *</label>
              <input required value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="VD: 0903 111 222" className="input-field" />
            </div>
            <div>
              <label className="label-text">Tỉnh / Thành phố *</label>
              <select value={senderProvince} onChange={(e) => setSenderProvince(e.target.value)} className="input-field">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Địa chỉ lấy hàng *</label>
              <input required value={senderAddress} onChange={(e) => setSenderAddress(e.target.value)} placeholder="Số nhà, đường, phường/xã, quận/huyện" className="input-field" />
            </div>
          </div>
          {!senderContactId && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input type="checkbox" checked={saveSender} onChange={(e) => setSaveSender(e.target.checked)} className="rounded border-slate-300 text-brand-700 focus:ring-brand-500" />
              Lưu người gửi này vào danh bạ khách hàng
            </label>
          )}
        </div>

        {/* Section 2: Receiver */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-brand-700 text-white flex items-center justify-center font-bold text-xs">2</div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Thông tin Người nhận</h3>
                <p className="text-[11px] text-slate-500">Đảm bảo số điện thoại chính xác để giao hàng nhanh</p>
              </div>
            </div>
            <select value={receiverContactId ?? ''} onChange={(e) => applyReceiverContact(e.target.value)} className="input-field sm:w-64 py-2 text-xs">
              <option value="">-- Chọn từ danh bạ --</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.province.split('(')[0].trim()})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Họ tên người nhận *</label>
              <input required value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="VD: Hoàng Yến Nhi" className="input-field" />
            </div>
            <div>
              <label className="label-text">Số điện thoại *</label>
              <input required value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} placeholder="VD: 0977 888 999" className="input-field" />
            </div>
            <div>
              <label className="label-text">Tỉnh / Thành phố *</label>
              <select value={receiverProvince} onChange={(e) => setReceiverProvince(e.target.value)} className="input-field">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p.code} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Địa chỉ giao hàng *</label>
              <input required value={receiverAddress} onChange={(e) => setReceiverAddress(e.target.value)} placeholder="Số nhà, đường, phường/xã, quận/huyện" className="input-field" />
            </div>
          </div>
          {!receiverContactId && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input type="checkbox" checked={saveReceiver} onChange={(e) => setSaveReceiver(e.target.checked)} className="rounded border-slate-300 text-brand-700 focus:ring-brand-500" />
              Lưu người nhận này vào danh bạ khách hàng
            </label>
          )}
        </div>

        {/* Section 3: Package & Service */}
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="h-8 w-8 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs">3</div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Hàng hóa &amp; Gói dịch vụ vận chuyển</h3>
              <p className="text-[11px] text-slate-500">Cước phí được tính tự động theo khối lượng &amp; khoảng cách</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-text">Tên hàng hóa *</label>
              <input required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="VD: Áo khoác thu đông (2 kiện)" className="input-field" />
            </div>
            <div>
              <label className="label-text">Danh mục hàng hóa</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="label-text">Khối lượng (kg) *</label>
              <input type="number" min="0.1" step="0.1" required value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="input-field tabular-nums" />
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="label-text">Tiền thu hộ COD (VNĐ)</label>
              <input type="number" min="0" step="10000" value={codAmount} onChange={(e) => setCodAmount(Number(e.target.value))} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Giá trị khai báo (VNĐ)</label>
              <input type="number" min="0" step="100000" value={declaredValue} onChange={(e) => setDeclaredValue(Number(e.target.value))} className="input-field tabular-nums" />
            </div>
            <div>
              <label className="label-text">Người thanh toán cước</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['sender', 'receiver'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPayer(p)}
                    className={`rounded-xl py-2.5 text-xs font-semibold border transition-all ${
                      payer === p
                        ? 'bg-brand-50 border-brand-600 text-brand-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p === 'sender' ? 'Người gửi' : 'Người nhận'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs font-semibold text-amber-800 cursor-pointer">
            <input type="checkbox" checked={fragile} onChange={(e) => setFragile(e.target.checked)} className="rounded border-amber-300 text-amber-600 focus:ring-amber-500" />
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Hàng dễ vỡ — Cần đóng gói &amp; bảo quản đặc biệt
          </label>

          {/* Service Selection Cards */}
          <div>
            <label className="label-text">Chọn gói dịch vụ vận chuyển</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {comparisons.map((item) => {
                const active = serviceType === item.service_type;
                return (
                  <button
                    key={item.service_type}
                    type="button"
                    onClick={() => setServiceType(item.service_type)}
                    className={`rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/20'
                        : 'border-slate-200 bg-white hover:border-brand-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-bold ${active ? 'text-brand-800' : 'text-slate-900'}`}>
                          {item.service_label}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {item.eta_text}
                        </p>
                      </div>
                      <p className={`text-sm font-extrabold tabular-nums ${active ? 'text-brand-700' : 'text-slate-800'}`}>
                        {formatVND(item.total_fee)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 4: Dispatch */}
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="h-8 w-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">4</div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Điều phối ban đầu (Tùy chọn)</h3>
              <p className="text-[11px] text-slate-500">Gán trước kho tiếp nhận, tài xế hoặc phương tiện</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="label-text">Kho tiếp nhận</label>
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="input-field">
                <option value="">-- Tự động / Chưa chọn --</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Tài xế lấy hàng</label>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className="input-field">
                <option value="">-- Chưa phân công --</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.region})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Phương tiện</label>
              <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="input-field">
                <option value="">-- Chưa gán xe --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.plate_number} • {v.type}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Ghi chú giao nhận</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="VD: Gọi trước khi giao 15 phút, cho xem hàng..." className="input-field resize-none" />
          </div>
        </div>
      </div>

      {/* Right Sticky Summary Column */}
      <div className="xl:col-span-1">
        <div className="card p-5 xl:sticky xl:top-20 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="h-9 w-9 rounded-xl bg-brand-700 text-white flex items-center justify-center">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Chi tiết tạm tính cước</h3>
              <p className="text-[11px] text-slate-500">Minh bạch • Đã gồm VAT 8%</p>
            </div>
          </div>

          <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold text-brand-900">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-brand-600" />
                {senderProvince.split('(')[0].trim()}
              </span>
              <span className="text-brand-400">→</span>
              <span>{receiverProvince.split('(')[0].trim()}</span>
            </div>
            {quote && (
              <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                <span>{quote.zone_label}</span>
                <span className="font-semibold">~{quote.distance_km} km</span>
              </div>
            )}
          </div>

          {quote && (
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Khối lượng tính cước</span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {quote.chargeable_weight_kg} kg
                  {quote.volumetric_weight_kg > quote.actual_weight_kg && (
                    <span className="text-[10px] text-amber-600 ml-1">(quy đổi)</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cước cơ bản ({quote.service_label})</span>
                <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.base_fee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phụ phí cân nặng vượt mức</span>
                <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.extra_weight_fee)}</span>
              </div>
              {quote.cod_fee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Phí thu hộ COD</span>
                  <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.cod_fee)}</span>
                </div>
              )}
              {quote.insurance_fee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Phí bảo hiểm hàng giá trị cao</span>
                  <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.insurance_fee)}</span>
                </div>
              )}
              {quote.fragile_fee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ phí hàng dễ vỡ</span>
                  <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.fragile_fee)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">VAT (8%)</span>
                <span className="font-semibold text-slate-800 tabular-nums">{formatVND(quote.vat)}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <span className="text-sm font-bold text-slate-900">Tổng cước vận chuyển</span>
                <span className="text-xl font-extrabold text-brand-700 tabular-nums">
                  {formatVND(quote.total_fee)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                Dự kiến giao: <strong className="text-slate-700">{quote.eta_text}</strong>
              </p>
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-3 text-sm">
            <Truck className="h-4 w-4" />
            Tạo đơn hàng &amp; Cấp mã vận đơn
          </button>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Vận đơn được cấp mã vạch tự động, lưu ngay vào trình duyệt và kích hoạt theo dõi hành trình.
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}
