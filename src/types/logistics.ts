export type OrderStatus =
  | 'pending'
  | 'picked_up'
  | 'in_warehouse'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed';

export type ServiceType = 'standard' | 'express' | 'same_day' | 'freight';

export type ContactRole = 'sender' | 'receiver' | 'both';
export type DriverStatus = 'available' | 'on_delivery' | 'off_duty';
export type VehicleStatus = 'available' | 'in_use' | 'maintenance';

export type PageId =
  | 'dashboard'
  | 'orders'
  | 'create-order'
  | 'tracking'
  | 'lookup'
  | 'contacts'
  | 'drivers'
  | 'vehicles'
  | 'warehouses'
  | 'calculator'
  | 'analytics';

export interface ProvinceInfo {
  code: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
  region: 'north' | 'central' | 'south';
}

export interface RoutePoint {
  lat: number;
  lng: number;
  label: string;
}

export interface OrderEvent {
  id: number;
  order_id: number;
  status: OrderStatus;
  title: string;
  description: string | null;
  location: string;
  lat: number | null;
  lng: number | null;
  created_at: string;
}

export interface Order {
  id: number;
  tracking_code: string;
  sender_contact_id: number | null;
  sender_name: string;
  sender_phone: string;
  sender_address: string;
  sender_province: string;
  receiver_contact_id: number | null;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  receiver_province: string;
  item_name: string;
  category: string;
  weight_kg: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  chargeable_weight_kg: number;
  declared_value: number;
  cod_amount: number;
  fragile: number;
  payer: 'sender' | 'receiver';
  service_type: ServiceType;
  base_fee: number;
  extra_weight_fee: number;
  cod_fee: number;
  insurance_fee: number;
  fragile_fee: number;
  vat: number;
  total_fee: number;
  distance_km: number;
  status: OrderStatus;
  warehouse_id: number | null;
  warehouse_name?: string | null;
  warehouse_code?: string | null;
  driver_id: number | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  vehicle_id: number | null;
  vehicle_plate?: string | null;
  vehicle_type?: string | null;
  current_location: string;
  current_lat: number;
  current_lng: number;
  progress_pct: number;
  notes: string | null;
  estimated_delivery: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  events: OrderEvent[];
  route?: RoutePoint[];
}

export interface Contact {
  id: number;
  name: string;
  company: string | null;
  phone: string;
  email: string | null;
  role: ContactRole;
  address: string;
  province: string;
  notes: string | null;
  created_at: string;
  sent_count?: number;
  received_count?: number;
  total_spent?: number;
}

export interface Driver {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  license_number: string;
  license_class: string;
  region: string;
  vehicle_id: number | null;
  vehicle_plate?: string | null;
  vehicle_type?: string | null;
  status: DriverStatus;
  rating: number;
  completed_orders: number;
  active_orders?: number;
  joined_at: string;
}

export interface Vehicle {
  id: number;
  plate_number: string;
  type: string;
  brand: string;
  max_weight_kg: number;
  volume_m3: number;
  fuel_type: string;
  last_maintenance: string | null;
  status: VehicleStatus;
  notes: string | null;
  assigned_driver_id?: number | null;
  assigned_driver_name?: string | null;
  current_cargo_kg?: number;
  active_orders?: number;
  created_at: string;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  province: string;
  address: string;
  manager_name: string;
  phone: string;
  capacity_units: number;
  current_load: number;
  area_sqm: number;
  lat: number;
  lng: number;
  status: 'active' | 'maintenance';
  stored_orders_count?: number;
  total_handled_orders?: number;
  created_at?: string;
}

export interface WarehouseLog {
  id: number;
  warehouse_id: number;
  warehouse_name?: string;
  warehouse_code?: string;
  order_id: number | null;
  tracking_code: string | null;
  action: 'inbound' | 'outbound';
  quantity: number;
  operator_name: string;
  note: string | null;
  created_at: string;
}

export interface ShippingRate {
  service_type: ServiceType;
  label: string;
  description: string;
  base_same_province: number;
  base_same_region: number;
  base_cross_region: number;
  per_kg_fee: number;
  cod_rate_pct: number;
  cod_min_fee: number;
  insurance_rate_pct: number;
  fragile_fee: number;
  eta_same_province: string;
  eta_same_region: string;
  eta_cross_region: string;
}

export interface ShippingQuote {
  service_type: ServiceType;
  service_label: string;
  zone: 'same_province' | 'same_region' | 'cross_region';
  zone_label: string;
  distance_km: number;
  actual_weight_kg: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  base_fee: number;
  extra_weight_fee: number;
  cod_fee: number;
  insurance_fee: number;
  fragile_fee: number;
  subtotal: number;
  vat: number;
  total_fee: number;
  eta_text: string;
  estimated_delivery_iso: string;
}

export interface LogisticsStoreData {
  rates: ShippingRate[];
  contacts: Contact[];
  warehouses: Warehouse[];
  vehicles: Vehicle[];
  drivers: Driver[];
  orders: Order[];
  warehouseLogs: WarehouseLog[];
}

export interface DashboardData {
  kpis: {
    total_orders: number;
    active_orders: number;
    in_transit_orders: number;
    out_for_delivery_orders: number;
    pending_orders: number;
    delivered_orders: number;
    failed_orders: number;
    delivery_success_rate: number;
    total_revenue: number;
    completed_revenue: number;
    pending_cod: number;
    total_cod: number;
    active_drivers: number;
    available_drivers: number;
    total_drivers: number;
    available_vehicles: number;
    in_use_vehicles: number;
    maintenance_vehicles: number;
    total_vehicles: number;
    warehouse_utilization: number;
  };
  status_breakdown: Array<{ status: OrderStatus; count: number }>;
  daily_trend: Array<{ date: string; label: string; revenue: number; orders: number }>;
  recent_orders: Order[];
  warehouses: Warehouse[];
}

export interface AnalyticsData {
  range: string;
  service: string;
  summary: {
    total_orders: number;
    delivered_orders: number;
    failed_orders: number;
    success_rate: number;
    total_revenue: number;
    completed_revenue: number;
    total_cod: number;
    avg_order_value: number;
    total_weight_kg: number;
  };
  daily: Array<{ date: string; label: string; revenue: number; cod: number; orders: number; delivered: number }>;
  by_service: Array<{ service_type: ServiceType; label: string; orders: number; revenue: number }>;
  top_routes: Array<{ route: string; orders: number; revenue: number }>;
  top_customers: Array<{ name: string; phone: string; province: string; orders: number; revenue: number; cod: number }>;
  top_drivers: Array<{ id: number; code: string; name: string; region: string; rating: number; orders: number; revenue: number; delivered: number }>;
}

export interface LiveNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'success' | 'warning';
}

export interface CreateOrderPrefill {
  sender?: Partial<Contact>;
  receiver?: Partial<Contact>;
  service_type?: ServiceType;
  weight_kg?: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  cod_amount?: number;
  declared_value?: number;
  fragile?: boolean;
}
