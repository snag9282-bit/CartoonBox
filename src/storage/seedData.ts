import { buildRoutePoints, findProvince, interpolateRoute } from '../services/geo.ts';
import { calculateShippingFee } from '../services/pricing.ts';
import type {
  Contact,
  Driver,
  LogisticsStoreData,
  Order,
  OrderEvent,
  OrderStatus,
  ServiceType,
  ShippingRate,
  Vehicle,
  Warehouse,
  WarehouseLog,
} from '../types/logistics.ts';

function daysAgoIso(days: number, hoursOffset = 0): string {
  return new Date(Date.now() - days * 86400_000 + hoursOffset * 3600_000).toISOString();
}

export function generateTrackingCode(existingOrders: Array<{ tracking_code: string }>, dateObj = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const prefix = `SLX-${y}${m}${d}-`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existingSet = new Set(existingOrders.map((o) => o.tracking_code));

  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const code = prefix + suffix;
    if (!existingSet.has(code)) return code;
  }
  return `${prefix}${Date.now().toString().slice(-4)}`;
}

export function createSeedData(): LogisticsStoreData {
  const rates: ShippingRate[] = [
    {
      service_type: 'standard',
      label: 'Tiêu chuẩn',
      description: 'Tối ưu chi phí, phù hợp hàng thương mại điện tử & bưu kiện phổ thông.',
      base_same_province: 22000,
      base_same_region: 32000,
      base_cross_region: 45000,
      per_kg_fee: 9000,
      cod_rate_pct: 0.8,
      cod_min_fee: 10000,
      insurance_rate_pct: 0.5,
      fragile_fee: 15000,
      eta_same_province: '1 ngày làm việc',
      eta_same_region: '1 - 2 ngày',
      eta_cross_region: '3 - 4 ngày',
    },
    {
      service_type: 'express',
      label: 'Giao nhanh',
      description: 'Ưu tiên phân loại và tuyến vận chuyển nhanh hàng không / cao tốc.',
      base_same_province: 35000,
      base_same_region: 52000,
      base_cross_region: 75000,
      per_kg_fee: 15000,
      cod_rate_pct: 0.8,
      cod_min_fee: 12000,
      insurance_rate_pct: 0.5,
      fragile_fee: 15000,
      eta_same_province: '6 - 10 giờ',
      eta_same_region: '24 giờ',
      eta_cross_region: '36 - 48 giờ',
    },
    {
      service_type: 'same_day',
      label: 'Hỏa tốc',
      description: 'Giao ngay trong ngày với tài xế chuyên tuyến, ưu tiên tuyệt đối.',
      base_same_province: 55000,
      base_same_region: 89000,
      base_cross_region: 145000,
      per_kg_fee: 24000,
      cod_rate_pct: 1.0,
      cod_min_fee: 15000,
      insurance_rate_pct: 0.6,
      fragile_fee: 20000,
      eta_same_province: '2 - 5 giờ',
      eta_same_region: 'Trong ngày (8 - 12 giờ)',
      eta_cross_region: 'Trong 24 giờ',
    },
    {
      service_type: 'freight',
      label: 'Hàng nặng',
      description: 'Chuyên biệt cho kiện hàng lớn, máy móc, pallet và hàng công nghiệp.',
      base_same_province: 80000,
      base_same_region: 120000,
      base_cross_region: 185000,
      per_kg_fee: 7000,
      cod_rate_pct: 0.6,
      cod_min_fee: 20000,
      insurance_rate_pct: 0.4,
      fragile_fee: 35000,
      eta_same_province: '1 ngày',
      eta_same_region: '2 ngày',
      eta_cross_region: '4 - 5 ngày',
    },
  ];

  const warehouses: Warehouse[] = [
    { id: 1, code: 'HUB-HCM-01', name: 'Kho Trung Chuyển Tân Bình', province: 'TP. Hồ Chí Minh', address: '88 Trường Chinh, P.12, Q. Tân Bình, TP.HCM', manager_name: 'Nguyễn Minh Tuấn', phone: '0903 456 781', capacity_units: 500, current_load: 385, area_sqm: 4200, lat: 10.7992, lng: 106.6528, status: 'active', created_at: daysAgoIso(180) },
    { id: 2, code: 'HUB-HAN-01', name: 'Kho Tổng Long Biên', province: 'Hà Nội', address: 'Số 15 Nguyễn Văn Linh, Long Biên, Hà Nội', manager_name: 'Trần Thị Thu Hà', phone: '0912 889 342', capacity_units: 450, current_load: 312, area_sqm: 3800, lat: 21.0419, lng: 105.8931, status: 'active', created_at: daysAgoIso(180) },
    { id: 3, code: 'HUB-DAD-01', name: 'Kho Phân Loại Liên Chiểu', province: 'Đà Nẵng', address: 'KCN Hòa Khánh, Q. Liên Chiểu, Đà Nẵng', manager_name: 'Lê Quang Vinh', phone: '0935 612 908', capacity_units: 300, current_load: 246, area_sqm: 2400, lat: 16.0748, lng: 108.1496, status: 'active', created_at: daysAgoIso(180) },
    { id: 4, code: 'HUB-BDG-01', name: 'Kho Công Nghiệp Thuận An', province: 'Bình Dương', address: 'Đường ĐT743, P. An Phú, Thuận An, Bình Dương', manager_name: 'Phạm Đức Anh', phone: '0987 224 510', capacity_units: 350, current_load: 205, area_sqm: 3100, lat: 10.9462, lng: 106.7315, status: 'active', created_at: daysAgoIso(180) },
    { id: 5, code: 'HUB-CTO-01', name: 'Kho Miền Tây Cái Răng', province: 'Cần Thơ', address: 'QL1A, P. Hưng Thạnh, Q. Cái Răng, Cần Thơ', manager_name: 'Huỳnh Ngọc Mai', phone: '0944 771 235', capacity_units: 220, current_load: 118, area_sqm: 1800, lat: 10.0086, lng: 105.7689, status: 'active', created_at: daysAgoIso(180) },
  ];

  const vehicles: Vehicle[] = [
    { id: 1, plate_number: '51D-482.19', type: 'Xe tải 1.5 tấn', brand: 'Isuzu QKR 270', max_weight_kg: 1500, volume_m3: 9.5, fuel_type: 'Dầu Diesel', last_maintenance: '2026-11-12', status: 'in_use', notes: 'Chuyên tuyến nội thành TP.HCM - Bình Dương', created_at: daysAgoIso(150) },
    { id: 2, plate_number: '51C-891.05', type: 'Xe container 15 tấn', brand: 'Hino 500 Series', max_weight_kg: 15000, volume_m3: 48, fuel_type: 'Dầu Diesel', last_maintenance: '2026-12-01', status: 'in_use', notes: 'Chạy trục Bắc - Nam HCM ↔ Hà Nội', created_at: daysAgoIso(150) },
    { id: 3, plate_number: '29H-334.72', type: 'Xe tải 5 tấn', brand: 'Hyundai Mighty EX8', max_weight_kg: 5000, volume_m3: 22, fuel_type: 'Dầu Diesel', last_maintenance: '2026-10-28', status: 'in_use', notes: 'Khai thác miền Bắc & Bắc Ninh - Hải Phòng', created_at: daysAgoIso(150) },
    { id: 4, plate_number: '29D-705.11', type: 'Xe van 500kg', brand: 'Suzuki Blind Van', max_weight_kg: 580, volume_m3: 2.6, fuel_type: 'Xăng', last_maintenance: '2026-11-25', status: 'available', notes: 'Giao hàng hỏa tốc nội thành Hà Nội', created_at: daysAgoIso(150) },
    { id: 5, plate_number: '43C-219.88', type: 'Xe tải 8 tấn', brand: 'Thaco Ollin 800', max_weight_kg: 8000, volume_m3: 32, fuel_type: 'Dầu Diesel', last_maintenance: '2026-12-05', status: 'in_use', notes: 'Tuyến miền Trung Đà Nẵng - Huế - Nha Trang', created_at: daysAgoIso(150) },
    { id: 6, plate_number: '61C-556.40', type: 'Xe tải 2.5 tấn', brand: 'Isuzu NPR 400', max_weight_kg: 2500, volume_m3: 14, fuel_type: 'Dầu Diesel', last_maintenance: '2026-11-18', status: 'available', notes: 'Sẵn sàng tại Kho Thuận An', created_at: daysAgoIso(150) },
    { id: 7, plate_number: '65C-109.33', type: 'Xe tải 1.5 tấn', brand: 'Kia Frontier K250', max_weight_kg: 1490, volume_m3: 8.8, fuel_type: 'Dầu Diesel', last_maintenance: '2026-10-15', status: 'available', notes: 'Tuyến Cần Thơ - Đồng bằng sông Cửu Long', created_at: daysAgoIso(150) },
    { id: 8, plate_number: '59G2-648.92', type: 'Xe máy điện giao nhanh', brand: 'VinFast Feliz S', max_weight_kg: 80, volume_m3: 0.25, fuel_type: 'Điện', last_maintenance: '2026-12-10', status: 'maintenance', notes: 'Thay lốp & kiểm tra pin định kỳ', created_at: daysAgoIso(150) },
  ];

  const drivers: Driver[] = [
    { id: 1, code: 'TX-001', name: 'Nguyễn Văn Hùng', phone: '0909 112 334', email: 'hung.nv@swiftlogix.vn', license_number: '790123456789', license_class: 'C', region: 'TP. Hồ Chí Minh', vehicle_id: 1, status: 'on_delivery', rating: 4.9, completed_orders: 342, joined_at: daysAgoIso(120) },
    { id: 2, code: 'TX-002', name: 'Trần Hoàng Nam', phone: '0918 556 778', email: 'nam.th@swiftlogix.vn', license_number: '790234567890', license_class: 'FC', region: 'TP. Hồ Chí Minh', vehicle_id: 2, status: 'on_delivery', rating: 4.9, completed_orders: 289, joined_at: daysAgoIso(120) },
    { id: 3, code: 'TX-003', name: 'Phạm Văn Đức', phone: '0983 221 445', email: 'duc.pv@swiftlogix.vn', license_number: '010345678901', license_class: 'C', region: 'Hà Nội', vehicle_id: 3, status: 'on_delivery', rating: 4.8, completed_orders: 256, joined_at: daysAgoIso(120) },
    { id: 4, code: 'TX-004', name: 'Lê Minh Khôi', phone: '0972 664 119', email: 'khoi.lm@swiftlogix.vn', license_number: '010456789012', license_class: 'B2', region: 'Hà Nội', vehicle_id: 4, status: 'available', rating: 4.7, completed_orders: 198, joined_at: daysAgoIso(120) },
    { id: 5, code: 'TX-005', name: 'Đặng Quốc Bảo', phone: '0935 881 203', email: 'bao.dq@swiftlogix.vn', license_number: '480567890123', license_class: 'C', region: 'Đà Nẵng', vehicle_id: 5, status: 'on_delivery', rating: 4.9, completed_orders: 221, joined_at: daysAgoIso(120) },
    { id: 6, code: 'TX-006', name: 'Võ Thanh Tùng', phone: '0908 443 771', email: 'tung.vt@swiftlogix.vn', license_number: '740678901234', license_class: 'C', region: 'Bình Dương', vehicle_id: 6, status: 'available', rating: 4.8, completed_orders: 174, joined_at: daysAgoIso(120) },
    { id: 7, code: 'TX-007', name: 'Bùi Hữu Lộc', phone: '0945 990 128', email: 'loc.bh@swiftlogix.vn', license_number: '920789012345', license_class: 'B2', region: 'Cần Thơ', vehicle_id: 7, status: 'available', rating: 4.6, completed_orders: 145, joined_at: daysAgoIso(120) },
    { id: 8, code: 'TX-008', name: 'Hoàng Gia Huy', phone: '0961 334 552', email: 'huy.hg@swiftlogix.vn', license_number: '790890123456', license_class: 'A1', region: 'TP. Hồ Chí Minh', vehicle_id: 8, status: 'off_duty', rating: 4.8, completed_orders: 412, joined_at: daysAgoIso(120) },
  ];

  const contacts: Contact[] = [
    { id: 1, name: 'Nguyễn Lan Anh', company: 'Công ty TNHH Thời Trang Aura', phone: '0903 111 222', email: 'lananh@aurafashion.vn', role: 'sender', address: '142 Lê Văn Sỹ, P.10, Q. Phú Nhuận', province: 'TP. Hồ Chí Minh', notes: 'Khách hàng VIP, lấy hàng mỗi 16h', created_at: daysAgoIso(90) },
    { id: 2, name: 'Trần Quang Huy', company: 'Siêu Thị Điện Máy Gia Phát', phone: '0912 333 444', email: 'huy.tq@giaphattech.vn', role: 'both', address: '56 Phố Huế, Hai Bà Trưng', province: 'Hà Nội', notes: 'Hàng dễ vỡ, luôn đóng xốp', created_at: daysAgoIso(90) },
    { id: 3, name: 'Lê Thị Hồng Nhung', company: 'Mỹ Phẩm Xanh Organica', phone: '0938 555 666', email: 'nhung@organica.vn', role: 'sender', address: '221 Nguyễn Văn Linh, Q. Thanh Khê', province: 'Đà Nẵng', notes: 'Cần đối soát COD thứ 2 & thứ 5', created_at: daysAgoIso(90) },
    { id: 4, name: 'Phạm Thành Đạt', company: 'Công ty Cơ Khí Chính Xác Việt Á', phone: '0989 777 888', email: 'dat.pt@vietamech.vn', role: 'sender', address: 'Lô C4, KCN VSIP 1, Thuận An', province: 'Bình Dương', notes: 'Hàng nặng, cần xe tải nâng', created_at: daysAgoIso(90) },
    { id: 5, name: 'Đỗ Thị Bích Ngọc', company: 'Cửa hàng Nông Sản Sạch Mekong', phone: '0946 222 333', email: 'ngoc@mekongfarm.vn', role: 'both', address: '78 Đường 30/4, Q. Ninh Kiều', province: 'Cần Thơ', notes: 'Ưu tiên giao nhanh trong 24h', created_at: daysAgoIso(90) },
    { id: 6, name: 'Vũ Minh Quân', company: 'Nhà phân phối Thiết bị Y tế MediCare', phone: '0904 666 777', email: 'quan.vm@medicare.vn', role: 'both', address: '19 Lạch Tray, Q. Ngô Quyền', province: 'Hải Phòng', notes: 'Bảo hiểm 100% giá trị hàng', created_at: daysAgoIso(90) },
    { id: 7, name: 'Hoàng Yến Nhi', company: 'Shop Giày Sneaker TrendZone', phone: '0977 888 999', email: 'nhi.hy@trendzone.vn', role: 'receiver', address: '312 Cầu Giấy, Q. Cầu Giấy', province: 'Hà Nội', notes: 'Gọi trước khi giao 15 phút', created_at: daysAgoIso(90) },
    { id: 8, name: 'Ngô Đức Thịnh', company: 'Trung tâm Nội Thất Hòa Bình', phone: '0932 444 555', email: 'thinh.nd@hoabinhdecor.vn', role: 'receiver', address: '89 Nguyễn Thị Minh Khai, Q.1', province: 'TP. Hồ Chí Minh', notes: 'Giao tại sảnh B hầm xe', created_at: daysAgoIso(90) },
    { id: 9, name: 'Bùi Phương Thảo', company: 'Tiệm Sách & Văn Phòng Phẩm An Nhiên', phone: '0919 101 202', email: 'thao.bp@annhienbook.vn', role: 'receiver', address: '45 Trần Phú, TP. Nha Trang', province: 'Khánh Hòa (Nha Trang)', notes: 'Không giao Chủ nhật', created_at: daysAgoIso(90) },
    { id: 10, name: 'Trịnh Công Minh', company: 'Công ty Linh Kiện Điện Tử Bắc Hà', phone: '0965 303 404', email: 'minh.tc@bacha.vn', role: 'both', address: 'KCN Yên Phong, TP. Bắc Ninh', province: 'Bắc Ninh', notes: 'Cần biên bản ký nhận 2 liên', created_at: daysAgoIso(90) },
    { id: 11, name: 'Dương Thị Mỹ Linh', company: 'Khách sạn & Spa Á Đông', phone: '0905 707 808', email: 'linh.dtm@adongspa.vn', role: 'receiver', address: '114 Lê Lợi, TP. Huế', province: 'Thừa Thiên Huế', notes: 'Giao giờ hành chính', created_at: daysAgoIso(90) },
    { id: 12, name: 'Phan Nhật Cường', company: 'Đại lý Phụ tùng Ô tô Miền Đông', phone: '0982 909 010', email: 'cuong.pn@otomiendong.vn', role: 'receiver', address: '230 Phạm Văn Thuận, Biên Hòa', province: 'Đồng Nai', notes: 'Thanh toán cước khi nhận hàng', created_at: daysAgoIso(90) },
  ];

  interface SeedOrderDef {
    code: string;
    senderIdx: number;
    receiverIdx: number;
    item: string;
    category: string;
    weight: number;
    l?: number;
    w?: number;
    h?: number;
    declared: number;
    cod: number;
    fragile: number;
    payer: 'sender' | 'receiver';
    service: ServiceType;
    status: OrderStatus;
    whIdx: number | null;
    driverIdx: number | null;
    vehicleIdx: number | null;
    progress: number;
    daysAgo: number;
    notes?: string;
  }

  const seedDefs: SeedOrderDef[] = [
    { code: 'SLX-20261225-A102', senderIdx: 0, receiverIdx: 6, item: 'Lô áo khoác thu đông (12 thùng)', category: 'Thời trang', weight: 18, l: 55, w: 40, h: 35, declared: 18500000, cod: 12400000, fragile: 0, payer: 'sender', service: 'express', status: 'in_transit', whIdx: 0, driverIdx: 1, vehicleIdx: 1, progress: 52, daysAgo: 1, notes: 'Giữ khô ráo, xếp tầng trên' },
    { code: 'SLX-20261225-B204', senderIdx: 1, receiverIdx: 7, item: 'Màn hình máy tính OLED 32 inch', category: 'Điện tử', weight: 8.5, l: 80, w: 22, h: 52, declared: 26000000, cod: 0, fragile: 1, payer: 'sender', service: 'express', status: 'in_transit', whIdx: 1, driverIdx: 1, vehicleIdx: 1, progress: 38, daysAgo: 1, notes: 'Hàng cực kỳ dễ vỡ, dựng thẳng đứng' },
    { code: 'SLX-20261225-C309', senderIdx: 2, receiverIdx: 8, item: 'Bộ mỹ phẩm dưỡng da hữu cơ', category: 'Mỹ phẩm', weight: 4.2, l: 30, w: 25, h: 20, declared: 6800000, cod: 6800000, fragile: 1, payer: 'receiver', service: 'standard', status: 'in_transit', whIdx: 2, driverIdx: 4, vehicleIdx: 4, progress: 64, daysAgo: 1, notes: 'Kiểm tra niêm phong khi nhận' },
    { code: 'SLX-20261225-D415', senderIdx: 3, receiverIdx: 9, item: 'Bộ bánh răng thép CNC công nghiệp', category: 'Cơ khí & Máy móc', weight: 45, l: 60, w: 50, h: 45, declared: 42000000, cod: 15000000, fragile: 0, payer: 'sender', service: 'freight', status: 'in_transit', whIdx: 3, driverIdx: 1, vehicleIdx: 1, progress: 72, daysAgo: 2, notes: 'Pallet gỗ đã đóng đai' },
    { code: 'SLX-20261225-E521', senderIdx: 4, receiverIdx: 7, item: 'Hộp quà đặc sản gạo ST25 & trái cây', category: 'Thực phẩm & Nông sản', weight: 12, l: 45, w: 35, h: 30, declared: 3200000, cod: 2450000, fragile: 0, payer: 'receiver', service: 'express', status: 'out_for_delivery', whIdx: 4, driverIdx: 0, vehicleIdx: 0, progress: 86, daysAgo: 0, notes: 'Giao trong buổi sáng' },
    { code: 'SLX-20261225-F630', senderIdx: 5, receiverIdx: 6, item: 'Máy đo huyết áp điện tử (20 bộ)', category: 'Thiết bị y tế', weight: 9.5, l: 48, w: 38, h: 28, declared: 19000000, cod: 0, fragile: 1, payer: 'sender', service: 'same_day', status: 'out_for_delivery', whIdx: 1, driverIdx: 2, vehicleIdx: 2, progress: 82, daysAgo: 0, notes: 'Ưu tiên giao trước 18h' },
    { code: 'SLX-20261225-G741', senderIdx: 0, receiverIdx: 11, item: 'Kiện phụ kiện thời trang cao cấp', category: 'Thời trang', weight: 6.0, l: 38, w: 28, h: 22, declared: 8500000, cod: 5200000, fragile: 0, payer: 'sender', service: 'same_day', status: 'out_for_delivery', whIdx: 0, driverIdx: 0, vehicleIdx: 0, progress: 88, daysAgo: 0 },
    { code: 'SLX-20261225-H852', senderIdx: 9, receiverIdx: 10, item: 'Linh kiện cảm biến quang học', category: 'Điện tử', weight: 3.5, l: 28, w: 22, h: 16, declared: 14000000, cod: 4800000, fragile: 1, payer: 'sender', service: 'express', status: 'in_transit', whIdx: 1, driverIdx: 4, vehicleIdx: 4, progress: 44, daysAgo: 1 },
    { code: 'SLX-20261224-J910', senderIdx: 2, receiverIdx: 10, item: 'Tinh dầu sả chanh spa (60 chai)', category: 'Mỹ phẩm', weight: 14, l: 42, w: 32, h: 26, declared: 11500000, cod: 8900000, fragile: 1, payer: 'sender', service: 'standard', status: 'in_warehouse', whIdx: 2, driverIdx: 4, vehicleIdx: 4, progress: 30, daysAgo: 1 },
    { code: 'SLX-20261224-K124', senderIdx: 3, receiverIdx: 11, item: 'Van thủy lực công nghiệp', category: 'Cơ khí & Máy móc', weight: 28, l: 50, w: 40, h: 35, declared: 22000000, cod: 0, fragile: 0, payer: 'sender', service: 'freight', status: 'in_warehouse', whIdx: 3, driverIdx: 5, vehicleIdx: 5, progress: 25, daysAgo: 1 },
    { code: 'SLX-20261224-L235', senderIdx: 1, receiverIdx: 5, item: 'Laptop doanh nhân Dell XPS 15', category: 'Điện tử', weight: 2.8, l: 42, w: 32, h: 12, declared: 48000000, cod: 0, fragile: 1, payer: 'sender', service: 'same_day', status: 'picked_up', whIdx: 1, driverIdx: 3, vehicleIdx: 3, progress: 15, daysAgo: 0 },
    { code: 'SLX-20261225-M346', senderIdx: 0, receiverIdx: 8, item: 'Bộ sưu tập đầm dạ hội cao cấp', category: 'Thời trang', weight: 5.5, l: 40, w: 32, h: 18, declared: 9200000, cod: 9200000, fragile: 0, payer: 'receiver', service: 'express', status: 'pending', whIdx: 0, driverIdx: null, vehicleIdx: null, progress: 0, daysAgo: 0, notes: 'Chờ điều phối tài xế lấy hàng' },
    { code: 'SLX-20261225-N457', senderIdx: 4, receiverIdx: 0, item: 'Cà phê hạt rang mộc (30 túi)', category: 'Thực phẩm & Nông sản', weight: 15, l: 45, w: 35, h: 30, declared: 5400000, cod: 3800000, fragile: 0, payer: 'sender', service: 'standard', status: 'pending', whIdx: 4, driverIdx: null, vehicleIdx: null, progress: 0, daysAgo: 0 },
    { code: 'SLX-20261223-P511', senderIdx: 0, receiverIdx: 6, item: 'Giày sneaker giới hạn (20 đôi)', category: 'Thời trang', weight: 16, l: 55, w: 42, h: 34, declared: 32000000, cod: 18500000, fragile: 0, payer: 'sender', service: 'express', status: 'delivered', whIdx: 0, driverIdx: 1, vehicleIdx: 1, progress: 100, daysAgo: 2 },
    { code: 'SLX-20261222-Q612', senderIdx: 3, receiverIdx: 5, item: 'Mô tơ điện công nghiệp 3 pha', category: 'Cơ khí & Máy móc', weight: 82, l: 75, w: 60, h: 55, declared: 65000000, cod: 0, fragile: 0, payer: 'sender', service: 'freight', status: 'delivered', whIdx: 3, driverIdx: 1, vehicleIdx: 1, progress: 100, daysAgo: 3 },
    { code: 'SLX-20261221-R713', senderIdx: 1, receiverIdx: 8, item: 'Máy in laser đa năng văn phòng', category: 'Điện tử', weight: 14.5, l: 52, w: 46, h: 40, declared: 12500000, cod: 7500000, fragile: 1, payer: 'sender', service: 'standard', status: 'delivered', whIdx: 1, driverIdx: 4, vehicleIdx: 4, progress: 100, daysAgo: 4 },
    { code: 'SLX-20261220-S814', senderIdx: 2, receiverIdx: 7, item: 'Set quà mỹ phẩm Noel (40 hộp)', category: 'Mỹ phẩm', weight: 11, l: 48, w: 36, h: 28, declared: 16000000, cod: 12000000, fragile: 1, payer: 'receiver', service: 'express', status: 'delivered', whIdx: 2, driverIdx: 0, vehicleIdx: 0, progress: 100, daysAgo: 5 },
    { code: 'SLX-20261219-T915', senderIdx: 5, receiverIdx: 10, item: 'Vật tư phòng khám nha khoa', category: 'Thiết bị y tế', weight: 7.2, l: 38, w: 30, h: 24, declared: 21000000, cod: 0, fragile: 1, payer: 'sender', service: 'express', status: 'delivered', whIdx: 1, driverIdx: 2, vehicleIdx: 2, progress: 100, daysAgo: 6 },
    { code: 'SLX-20261217-U116', senderIdx: 4, receiverIdx: 11, item: 'Mật ong hoa nhãn nguyên chất', category: 'Thực phẩm & Nông sản', weight: 19, l: 44, w: 34, h: 32, declared: 7600000, cod: 4900000, fragile: 1, payer: 'sender', service: 'standard', status: 'delivered', whIdx: 4, driverIdx: 6, vehicleIdx: 6, progress: 100, daysAgo: 8 },
    { code: 'SLX-20261216-V217', senderIdx: 9, receiverIdx: 7, item: 'Bo mạch chủ công nghiệp (50 cái)', category: 'Điện tử', weight: 13.5, l: 50, w: 40, h: 30, declared: 55000000, cod: 22000000, fragile: 1, payer: 'sender', service: 'express', status: 'delivered', whIdx: 1, driverIdx: 1, vehicleIdx: 1, progress: 100, daysAgo: 9 },
    { code: 'SLX-20261215-W318', senderIdx: 0, receiverIdx: 10, item: 'Đơn hàng vải lụa cao cấp', category: 'Thời trang', weight: 22, l: 60, w: 40, h: 30, declared: 14500000, cod: 9000000, fragile: 0, payer: 'receiver', service: 'standard', status: 'delivered', whIdx: 0, driverIdx: 4, vehicleIdx: 4, progress: 100, daysAgo: 10 },
    { code: 'SLX-20261213-X419', senderIdx: 3, receiverIdx: 6, item: 'Khuôn ép nhựa chính xác', category: 'Cơ khí & Máy móc', weight: 110, l: 80, w: 65, h: 55, declared: 95000000, cod: 0, fragile: 0, payer: 'sender', service: 'freight', status: 'delivered', whIdx: 3, driverIdx: 1, vehicleIdx: 1, progress: 100, daysAgo: 12 },
    { code: 'SLX-20261211-Y520', senderIdx: 1, receiverIdx: 11, item: 'Máy lọc không khí nội địa', category: 'Điện tử', weight: 9.8, l: 46, w: 38, h: 62, declared: 11800000, cod: 11800000, fragile: 1, payer: 'receiver', service: 'standard', status: 'delivered', whIdx: 1, driverIdx: 0, vehicleIdx: 0, progress: 100, daysAgo: 14 },
    { code: 'SLX-20261209-Z621', senderIdx: 2, receiverIdx: 6, item: 'Hàng khuyến mãi mỹ phẩm thiên nhiên', category: 'Mỹ phẩm', weight: 6.5, l: 35, w: 28, h: 24, declared: 4800000, cod: 3500000, fragile: 1, payer: 'sender', service: 'same_day', status: 'delivered', whIdx: 2, driverIdx: 3, vehicleIdx: 3, progress: 100, daysAgo: 16 },
    { code: 'SLX-20261206-A722', senderIdx: 5, receiverIdx: 7, item: 'Tủ sấy dụng cụ y tế mini', category: 'Thiết bị y tế', weight: 24, l: 58, w: 48, h: 52, declared: 29000000, cod: 0, fragile: 1, payer: 'sender', service: 'freight', status: 'delivered', whIdx: 0, driverIdx: 5, vehicleIdx: 5, progress: 100, daysAgo: 19 },
    { code: 'SLX-20261221-F899', senderIdx: 0, receiverIdx: 9, item: 'Phụ kiện đóng gói mẫu', category: 'Văn phòng phẩm', weight: 3.2, l: 30, w: 25, h: 18, declared: 1500000, cod: 1200000, fragile: 0, payer: 'receiver', service: 'standard', status: 'failed', whIdx: 1, driverIdx: 2, vehicleIdx: 2, progress: 92, daysAgo: 4, notes: 'Không liên lạc được người nhận lần 2, hẹn giao lại' },
  ];

  const rateMap = new Map(rates.map((r) => [r.service_type, r]));
  let nextEventId = 1;
  const orders: Order[] = [];

  seedDefs.forEach((def, idx) => {
    const orderId = idx + 1;
    const sender = contacts[def.senderIdx];
    const receiver = contacts[def.receiverIdx];
    const rate = rateMap.get(def.service) ?? rates[0];
    const quote = calculateShippingFee(
      {
        from_province: sender.province,
        to_province: receiver.province,
        weight_kg: def.weight,
        length_cm: def.l ?? 0,
        width_cm: def.w ?? 0,
        height_cm: def.h ?? 0,
        cod_amount: def.cod,
        declared_value: def.declared,
        fragile: def.fragile === 1,
        service_type: def.service,
      },
      rate,
    );

    const pt = interpolateRoute(sender.province, receiver.province, def.progress);
    const createdAt = daysAgoIso(def.daysAgo, -10);
    const updatedAt = daysAgoIso(Math.max(0, def.daysAgo - 0.5), -1);
    const deliveredAt = def.status === 'delivered' ? daysAgoIso(Math.max(0, def.daysAgo - 0.3), -2) : null;
    const estDelivery = new Date(
      new Date(createdAt).getTime() +
        (def.service === 'same_day' ? 8 : def.service === 'express' ? 36 : 72) * 3600_000,
    ).toISOString();

    const fromProv = findProvince(sender.province);
    const toProv = findProvince(receiver.province);
    const wh = def.whIdx !== null ? warehouses[def.whIdx] : null;
    const driver = def.driverIdx !== null ? drivers[def.driverIdx] : null;

    const currentLocation =
      def.status === 'pending'
        ? `Điểm gửi hàng - ${fromProv.shortName}`
        : def.status === 'delivered'
          ? `Đã giao tại ${toProv.shortName}`
          : def.status === 'in_warehouse' && wh
            ? wh.name
            : pt.locationLabel;

    const events: OrderEvent[] = [];
    const stageOrder: OrderStatus[] = [
      'pending',
      'picked_up',
      'in_warehouse',
      'in_transit',
      'out_for_delivery',
      'delivered',
    ];
    const targetStageIdx = def.status === 'failed' ? 4 : stageOrder.indexOf(def.status);

    for (let s = 0; s <= targetStageIdx; s++) {
      const st = stageOrder[s];
      const eventTime = daysAgoIso(def.daysAgo, -10 + s * 2);
      const evProgress =
        s === 0
          ? 0
          : s === 1
            ? 10
            : s === 2
              ? 25
              : s === 3
                ? Math.min(def.progress, 60)
                : s === 4
                  ? Math.max(def.progress, 85)
                  : 100;
      const evPt = interpolateRoute(sender.province, receiver.province, evProgress);

      const meta: Record<string, { title: string; desc: string; loc: string }> = {
        pending: {
          title: 'Tiếp nhận đơn hàng mới',
          desc: `Khởi tạo vận đơn ${def.code} — Dịch vụ ${rate.label}.`,
          loc: `${sender.address}, ${sender.province}`,
        },
        picked_up: {
          title: 'Tài xế đã lấy hàng thành công',
          desc: driver
            ? `Tài xế ${driver.name} đã nhận kiện hàng (${def.weight} kg).`
            : 'Đã thu gom hàng từ người gửi.',
          loc: `Khu vực ${fromProv.shortName}`,
        },
        in_warehouse: {
          title: 'Đã nhập kho phân loại',
          desc: wh
            ? `Quét mã vạch & phân tuyến tại ${wh.name}.`
            : 'Đã lưu kho chờ xuất tuyến.',
          loc: wh ? wh.name : fromProv.shortName,
        },
        in_transit: {
          title: 'Đang trung chuyển liên tỉnh',
          desc: `Phương tiện đang di chuyển theo hành trình ${fromProv.shortName} → ${toProv.shortName}.`,
          loc: evPt.locationLabel,
        },
        out_for_delivery: {
          title: 'Đang giao hàng đến người nhận',
          desc: `Nhân viên giao nhận đang trên đường giao tới ${receiver.name} (${receiver.phone}).`,
          loc: `Trung tâm ${toProv.shortName}`,
        },
        delivered: {
          title: 'Giao hàng thành công',
          desc: `Người nhận ${receiver.name} đã ký nhận đầy đủ.${
            def.cod > 0 ? ` Đã thu hộ COD ${def.cod.toLocaleString('vi-VN')} ₫.` : ''
          }`,
          loc: `${receiver.address}, ${receiver.province}`,
        },
      };

      const m = meta[st];
      events.push({
        id: nextEventId++,
        order_id: orderId,
        status: st,
        title: m.title,
        description: m.desc,
        location: m.loc,
        lat: evPt.lat,
        lng: evPt.lng,
        created_at: eventTime,
      });
    }

    if (def.status === 'failed') {
      events.push({
        id: nextEventId++,
        order_id: orderId,
        status: 'failed',
        title: 'Giao hàng không thành công',
        description: def.notes ?? 'Không liên lạc được với người nhận. Đơn hàng tạm hoàn về kho.',
        location: toProv.shortName,
        lat: pt.lat,
        lng: pt.lng,
        created_at: updatedAt,
      });
    }

    // Store events newest-first
    events.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);

    orders.push({
      id: orderId,
      tracking_code: def.code,
      sender_contact_id: sender.id,
      sender_name: sender.name,
      sender_phone: sender.phone,
      sender_address: sender.address,
      sender_province: sender.province,
      receiver_contact_id: receiver.id,
      receiver_name: receiver.name,
      receiver_phone: receiver.phone,
      receiver_address: receiver.address,
      receiver_province: receiver.province,
      item_name: def.item,
      category: def.category,
      weight_kg: def.weight,
      length_cm: def.l ?? 0,
      width_cm: def.w ?? 0,
      height_cm: def.h ?? 0,
      chargeable_weight_kg: quote.chargeable_weight_kg,
      declared_value: def.declared,
      cod_amount: def.cod,
      fragile: def.fragile,
      payer: def.payer,
      service_type: def.service,
      base_fee: quote.base_fee,
      extra_weight_fee: quote.extra_weight_fee,
      cod_fee: quote.cod_fee,
      insurance_fee: quote.insurance_fee,
      fragile_fee: quote.fragile_fee,
      vat: quote.vat,
      total_fee: quote.total_fee,
      distance_km: quote.distance_km,
      status: def.status,
      warehouse_id: wh ? wh.id : null,
      driver_id: driver ? driver.id : null,
      vehicle_id: def.vehicleIdx !== null ? vehicles[def.vehicleIdx].id : null,
      current_location: currentLocation,
      current_lat: pt.lat,
      current_lng: pt.lng,
      progress_pct: def.progress,
      notes: def.notes ?? null,
      estimated_delivery: estDelivery,
      delivered_at: deliveredAt,
      created_at: createdAt,
      updated_at: updatedAt,
      events,
      route: buildRoutePoints(sender.province, receiver.province),
    });
  });

  const operators = ['Nguyễn Minh Tuấn', 'Trần Thị Thu Hà', 'Lê Quang Vinh', 'Phạm Đức Anh', 'Huỳnh Ngọc Mai'];
  const warehouseLogs: WarehouseLog[] = [];
  for (let i = 0; i < Math.min(14, orders.length); i++) {
    const o = orders[i];
    if (!o.warehouse_id) continue;
    const whIdx = o.warehouse_id - 1;
    const action = o.status === 'in_warehouse' ? 'inbound' : i % 2 === 0 ? 'outbound' : 'inbound';
    warehouseLogs.push({
      id: i + 1,
      warehouse_id: o.warehouse_id,
      order_id: o.id,
      tracking_code: o.tracking_code,
      action,
      quantity: 1,
      operator_name: operators[whIdx] ?? 'Nhân viên kho',
      note:
        action === 'inbound'
          ? 'Quét mã nhập kho phân loại tự động'
          : 'Xuất kho bàn giao tài xế vận chuyển tuyến chính',
      created_at: daysAgoIso(Math.max(0, seedDefs[i].daysAgo), -(i % 8)),
    });
  }

  return { rates, contacts, warehouses, vehicles, drivers, orders, warehouseLogs };
}
