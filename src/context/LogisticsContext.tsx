import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AnalyticsData,
  Contact,
  ContactRole,
  DashboardData,
  Driver,
  DriverStatus,
  LiveNotification,
  LogisticsStoreData,
  Order,
  OrderEvent,
  OrderStatus,
  ServiceType,
  ShippingRate,
  Vehicle,
  VehicleStatus,
  Warehouse,
  WarehouseLog,
} from '../types/logistics';
import {
  computeAnalyticsData,
  computeDashboardData,
  enrichContacts,
  enrichDrivers,
  enrichOrder,
  enrichVehicles,
  enrichWarehouseLogs,
  enrichWarehouses,
} from '../services/analytics';
import { buildRoutePoints, findProvince, interpolateRoute } from '../services/geo';
import { calculateShippingFee } from '../services/pricing';
import { generateTrackingCode } from '../storage/seedData';
import {
  loadStoreData,
  parseBackupJson,
  resetStoreToSeed,
  saveAllStoreData,
  serializeBackup,
} from '../storage/storage';

const STATUS_PROGRESS_DEFAULT: Record<OrderStatus, number> = {
  pending: 0,
  picked_up: 14,
  in_warehouse: 28,
  in_transit: 55,
  out_for_delivery: 86,
  delivered: 100,
  failed: 90,
};

const STATUS_TITLES: Record<OrderStatus, string> = {
  pending: 'Chờ lấy hàng',
  picked_up: 'Tài xế đã lấy hàng',
  in_warehouse: 'Đã nhập kho phân loại',
  in_transit: 'Đang vận chuyển liên tỉnh',
  out_for_delivery: 'Đang giao hàng cho người nhận',
  delivered: 'Giao hàng thành công',
  failed: 'Giao hàng thất bại / Hẹn giao lại',
};

export interface CreateOrderInput {
  sender_contact_id?: number | null;
  sender_name: string;
  sender_phone: string;
  sender_address: string;
  sender_province: string;
  save_sender?: boolean;
  receiver_contact_id?: number | null;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  receiver_province: string;
  save_receiver?: boolean;
  item_name: string;
  category: string;
  weight_kg: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  declared_value?: number;
  cod_amount?: number;
  fragile?: boolean;
  payer?: 'sender' | 'receiver';
  service_type: ServiceType;
  warehouse_id?: number | null;
  driver_id?: number | null;
  vehicle_id?: number | null;
  notes?: string;
}

export interface UpdateOrderPatch {
  status?: OrderStatus;
  driver_id?: number | null;
  vehicle_id?: number | null;
  warehouse_id?: number | null;
  location?: string;
  event_title?: string;
  event_note?: string;
  notes?: string | null;
  progress_pct?: number;
}

export interface WarehouseMovementInput {
  action: 'inbound' | 'outbound';
  order_id?: number | null;
  quantity: number;
  operator_name: string;
  note?: string;
}

interface LogisticsContextValue {
  // Enriched collections
  orders: Order[];
  contacts: Contact[];
  drivers: Driver[];
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  warehouseLogs: WarehouseLog[];
  rates: ShippingRate[];
  dashboard: DashboardData;
  notifications: LiveNotification[];
  simulationEnabled: boolean;
  lastSavedAt: string;

  // Selectors
  getOrderById: (id: number) => Order | undefined;
  lookupOrders: (query: string) => Order[];
  getAnalytics: (range: '7d' | '30d' | '90d' | 'all', service: string) => AnalyticsData;

  // Orders CRUD
  createOrder: (input: CreateOrderInput) => Order;
  updateOrder: (id: number, patch: UpdateOrderPatch) => Order;
  deleteOrder: (id: number) => void;

  // Contacts CRUD
  createContact: (input: {
    name: string;
    company?: string;
    phone: string;
    email?: string;
    role: ContactRole;
    address: string;
    province: string;
    notes?: string;
  }) => Contact;
  updateContact: (id: number, input: Partial<Contact>) => Contact;
  deleteContact: (id: number) => void;

  // Drivers CRUD
  createDriver: (input: {
    name: string;
    phone: string;
    email?: string;
    license_number: string;
    license_class: string;
    region: string;
    vehicle_id?: number | null;
    status: DriverStatus;
  }) => Driver;
  updateDriver: (id: number, input: Partial<Driver>) => Driver;
  deleteDriver: (id: number) => void;

  // Vehicles CRUD
  createVehicle: (input: {
    plate_number: string;
    type: string;
    brand: string;
    max_weight_kg: number;
    volume_m3: number;
    fuel_type: string;
    last_maintenance?: string;
    status: VehicleStatus;
    notes?: string;
  }) => Vehicle;
  updateVehicle: (id: number, input: Partial<Vehicle>) => Vehicle;
  deleteVehicle: (id: number) => void;

  // Warehouses CRUD & movement
  createWarehouse: (input: {
    name: string;
    province: string;
    address: string;
    manager_name: string;
    phone: string;
    capacity_units: number;
    area_sqm: number;
    status: 'active' | 'maintenance';
  }) => Warehouse;
  updateWarehouse: (id: number, input: Partial<Warehouse>) => Warehouse;
  deleteWarehouse: (id: number) => void;
  recordWarehouseMovement: (warehouseId: number, input: WarehouseMovementInput) => void;

  // Shipping rates
  updateShippingRate: (serviceType: ServiceType, patch: Partial<ShippingRate>) => void;

  // Simulator
  setSimulationEnabled: (enabled: boolean) => void;
  stepSimulationOnce: () => number;

  // Notifications & Backup/Reset
  clearNotifications: () => void;
  exportBackupJson: () => string;
  importBackupJson: (text: string) => void;
  resetDemoData: () => void;
}

const LogisticsContext = createContext<LogisticsContextValue | null>(null);

function nextNumericId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

function nextEventId(orders: Order[]): number {
  let max = 0;
  for (const o of orders) {
    for (const ev of o.events ?? []) {
      if (ev.id > max) max = ev.id;
    }
  }
  return max + 1;
}

export function LogisticsProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LogisticsStoreData>(() => loadStoreData());
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [simulationEnabled, setSimulationEnabled] = useState(true);
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => new Date().toISOString());
  const isFirstRender = useRef(true);

  // Sync every change immediately to localStorage
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    saveAllStoreData(data);
    setLastSavedAt(new Date().toISOString());
  }, [data]);

  const pushNotif = useCallback(
    (title: string, message: string, type: LiveNotification['type'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          message,
          time: new Date().toISOString(),
          type,
        },
        ...prev.slice(0, 19),
      ]);
    },
    [],
  );

  // Derived / enriched selectors
  const orders = useMemo(
    () =>
      data.orders.map((o) => enrichOrder(o, data.drivers, data.vehicles, data.warehouses)),
    [data.orders, data.drivers, data.vehicles, data.warehouses],
  );
  const contacts = useMemo(
    () => enrichContacts(data.contacts, data.orders),
    [data.contacts, data.orders],
  );
  const drivers = useMemo(
    () => enrichDrivers(data.drivers, data.vehicles, data.orders),
    [data.drivers, data.vehicles, data.orders],
  );
  const vehicles = useMemo(
    () => enrichVehicles(data.vehicles, data.drivers, data.orders),
    [data.vehicles, data.drivers, data.orders],
  );
  const warehouses = useMemo(
    () => enrichWarehouses(data.warehouses, data.orders),
    [data.warehouses, data.orders],
  );
  const warehouseLogs = useMemo(
    () => enrichWarehouseLogs(data.warehouseLogs, data.warehouses),
    [data.warehouseLogs, data.warehouses],
  );
  const dashboard = useMemo(() => computeDashboardData(data), [data]);

  const getOrderById = useCallback(
    (id: number) => orders.find((o) => o.id === id),
    [orders],
  );

  const lookupOrders = useCallback(
    (query: string): Order[] => {
      const trimmed = query.trim();
      if (!trimmed) return [];
      const tokens = trimmed
        .split(/[\s,;]+/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const matched = new Map<number, Order>();
      for (const token of tokens) {
        const cleanDigits = token.replace(/\s+/g, '');
        for (const o of orders) {
          if (
            o.tracking_code.toLowerCase().includes(token) ||
            o.sender_phone.replace(/\s+/g, '').includes(cleanDigits) ||
            o.receiver_phone.replace(/\s+/g, '').includes(cleanDigits)
          ) {
            matched.set(o.id, o);
          }
        }
      }
      return Array.from(matched.values()).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    },
    [orders],
  );

  const getAnalytics = useCallback(
    (range: '7d' | '30d' | '90d' | 'all', service: string) =>
      computeAnalyticsData(data, range, service),
    [data],
  );

  // ---------------- ORDERS ----------------
  const createOrder = useCallback(
    (input: CreateOrderInput): Order => {
      const rate =
        data.rates.find((r) => r.service_type === input.service_type) ?? data.rates[0];
      const quote = calculateShippingFee(
        {
          from_province: input.sender_province,
          to_province: input.receiver_province,
          weight_kg: input.weight_kg,
          length_cm: input.length_cm,
          width_cm: input.width_cm,
          height_cm: input.height_cm,
          cod_amount: input.cod_amount,
          declared_value: input.declared_value,
          fragile: input.fragile,
          service_type: input.service_type,
        },
        rate,
      );

      const now = new Date().toISOString();
      const trackingCode = generateTrackingCode(data.orders);
      const fromProv = findProvince(input.sender_province);
      const pt = interpolateRoute(input.sender_province, input.receiver_province, 0);

      let senderContactId = input.sender_contact_id ?? null;
      let receiverContactId = input.receiver_contact_id ?? null;
      const newContacts = [...data.contacts];

      if (input.save_sender && !senderContactId) {
        const id = nextNumericId(newContacts);
        senderContactId = id;
        newContacts.unshift({
          id,
          name: input.sender_name.trim(),
          company: null,
          phone: input.sender_phone.trim(),
          email: null,
          role: 'sender',
          address: input.sender_address.trim(),
          province: input.sender_province,
          notes: null,
          created_at: now,
        });
      }
      if (input.save_receiver && !receiverContactId) {
        const id = nextNumericId(newContacts);
        receiverContactId = id;
        newContacts.unshift({
          id,
          name: input.receiver_name.trim(),
          company: null,
          phone: input.receiver_phone.trim(),
          email: null,
          role: 'receiver',
          address: input.receiver_address.trim(),
          province: input.receiver_province,
          notes: null,
          created_at: now,
        });
      }

      const orderId = nextNumericId(data.orders);
      const evId = nextEventId(data.orders);
      const currentLocation = `Điểm gửi hàng - ${fromProv.shortName}`;
      const newOrder: Order = {
        id: orderId,
        tracking_code: trackingCode,
        sender_contact_id: senderContactId,
        sender_name: input.sender_name.trim(),
        sender_phone: input.sender_phone.trim(),
        sender_address: input.sender_address.trim(),
        sender_province: input.sender_province,
        receiver_contact_id: receiverContactId,
        receiver_name: input.receiver_name.trim(),
        receiver_phone: input.receiver_phone.trim(),
        receiver_address: input.receiver_address.trim(),
        receiver_province: input.receiver_province,
        item_name: input.item_name.trim(),
        category: input.category || 'Hàng hóa thông thường',
        weight_kg: Math.max(0.1, Number(input.weight_kg) || 1),
        length_cm: Math.max(0, Number(input.length_cm) || 0),
        width_cm: Math.max(0, Number(input.width_cm) || 0),
        height_cm: Math.max(0, Number(input.height_cm) || 0),
        chargeable_weight_kg: quote.chargeable_weight_kg,
        declared_value: Math.max(0, Math.round(Number(input.declared_value) || 0)),
        cod_amount: Math.max(0, Math.round(Number(input.cod_amount) || 0)),
        fragile: input.fragile ? 1 : 0,
        payer: input.payer === 'receiver' ? 'receiver' : 'sender',
        service_type: input.service_type,
        base_fee: quote.base_fee,
        extra_weight_fee: quote.extra_weight_fee,
        cod_fee: quote.cod_fee,
        insurance_fee: quote.insurance_fee,
        fragile_fee: quote.fragile_fee,
        vat: quote.vat,
        total_fee: quote.total_fee,
        distance_km: quote.distance_km,
        status: 'pending',
        warehouse_id: input.warehouse_id ?? null,
        driver_id: input.driver_id ?? null,
        vehicle_id: input.vehicle_id ?? null,
        current_location: currentLocation,
        current_lat: pt.lat,
        current_lng: pt.lng,
        progress_pct: 0,
        notes: input.notes?.trim() || null,
        estimated_delivery: quote.estimated_delivery_iso,
        delivered_at: null,
        created_at: now,
        updated_at: now,
        events: [
          {
            id: evId,
            order_id: orderId,
            status: 'pending',
            title: 'Tiếp nhận đơn hàng mới',
            description: `Khởi tạo vận đơn ${trackingCode} — Gói ${rate.label}, khối lượng ${input.weight_kg} kg.${
              (input.cod_amount ?? 0) > 0
                ? ` COD: ${Math.round(input.cod_amount ?? 0).toLocaleString('vi-VN')} ₫.`
                : ''
            }`,
            location: currentLocation,
            lat: pt.lat,
            lng: pt.lng,
            created_at: now,
          },
        ],
        route: buildRoutePoints(input.sender_province, input.receiver_province),
      };

      const nextWarehouses = input.warehouse_id
        ? data.warehouses.map((w) =>
            w.id === input.warehouse_id
              ? { ...w, current_load: Math.min(w.capacity_units, w.current_load + 1) }
              : w,
          )
        : data.warehouses;

      const nextLogs = input.warehouse_id
        ? [
            {
              id: nextNumericId(data.warehouseLogs),
              warehouse_id: input.warehouse_id,
              order_id: orderId,
              tracking_code: trackingCode,
              action: 'inbound' as const,
              quantity: 1,
              operator_name: 'Hệ thống điều phối',
              note: 'Đăng ký tiếp nhận từ đơn hàng mới',
              created_at: now,
            },
            ...data.warehouseLogs,
          ]
        : data.warehouseLogs;

      setData((prev) => ({
        ...prev,
        contacts: newContacts,
        warehouses: nextWarehouses,
        warehouseLogs: nextLogs,
        orders: [newOrder, ...prev.orders],
      }));

      pushNotif('Đơn hàng mới', `${trackingCode} • ${newOrder.item_name}`, 'success');
      return enrichOrder(newOrder, data.drivers, data.vehicles, nextWarehouses);
    },
    [data, pushNotif],
  );

  const updateOrder = useCallback(
    (id: number, patch: UpdateOrderPatch): Order => {
      const existing = data.orders.find((o) => o.id === id);
      if (!existing) throw new Error('Không tìm thấy đơn hàng.');

      const now = new Date().toISOString();
      const nextStatus = patch.status ?? existing.status;
      const statusChanged = patch.status !== undefined && patch.status !== existing.status;
      const nextDriverId = patch.driver_id !== undefined ? patch.driver_id : existing.driver_id;
      const nextVehicleId = patch.vehicle_id !== undefined ? patch.vehicle_id : existing.vehicle_id;
      const nextWarehouseId = patch.warehouse_id !== undefined ? patch.warehouse_id : existing.warehouse_id;
      const nextProgress =
        patch.progress_pct !== undefined
          ? Math.max(0, Math.min(100, patch.progress_pct))
          : statusChanged
            ? STATUS_PROGRESS_DEFAULT[nextStatus]
            : existing.progress_pct;

      const pt = interpolateRoute(existing.sender_province, existing.receiver_province, nextProgress);
      const nextLocation = patch.location?.trim()
        ? patch.location.trim()
        : statusChanged
          ? pt.locationLabel
          : existing.current_location;

      const events: OrderEvent[] = [...(existing.events ?? [])];
      if (statusChanged || patch.event_note) {
        events.unshift({
          id: nextEventId(data.orders),
          order_id: existing.id,
          status: nextStatus,
          title:
            patch.event_title ??
            (statusChanged ? STATUS_TITLES[nextStatus] : 'Cập nhật vị trí / Ghi chú'),
          description:
            patch.event_note ?? `Vận đơn ${existing.tracking_code} được cập nhật tại ${nextLocation}.`,
          location: nextLocation,
          lat: pt.lat,
          lng: pt.lng,
          created_at: now,
        });
      }

      const updated: Order = {
        ...existing,
        status: nextStatus,
        driver_id: nextDriverId,
        vehicle_id: nextVehicleId,
        warehouse_id: nextWarehouseId,
        notes: patch.notes !== undefined ? patch.notes : existing.notes,
        progress_pct: nextProgress,
        current_location: nextLocation,
        current_lat: pt.lat,
        current_lng: pt.lng,
        delivered_at:
          nextStatus === 'delivered' ? existing.delivered_at ?? now : null,
        updated_at: now,
        events,
      };

      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === id ? updated : o)),
        drivers:
          statusChanged && nextStatus === 'delivered' && nextDriverId
            ? prev.drivers.map((d) =>
                d.id === nextDriverId ? { ...d, completed_orders: d.completed_orders + 1 } : d,
              )
            : prev.drivers,
      }));

      if (statusChanged) {
        pushNotif('Cập nhật vận đơn', `${updated.tracking_code} → ${STATUS_TITLES[nextStatus]}`, 'info');
      }

      return enrichOrder(updated, data.drivers, data.vehicles, data.warehouses);
    },
    [data, pushNotif],
  );

  const deleteOrder = useCallback((id: number) => {
    setData((prev) => {
      const target = prev.orders.find((o) => o.id === id);
      return {
        ...prev,
        orders: prev.orders.filter((o) => o.id !== id),
        warehouses: target?.warehouse_id
          ? prev.warehouses.map((w) =>
              w.id === target.warehouse_id
                ? { ...w, current_load: Math.max(0, w.current_load - 1) }
                : w,
            )
          : prev.warehouses,
      };
    });
  }, []);

  // ---------------- CONTACTS ----------------
  const createContact = useCallback(
    (input: {
      name: string;
      company?: string;
      phone: string;
      email?: string;
      role: ContactRole;
      address: string;
      province: string;
      notes?: string;
    }): Contact => {
      const newItem: Contact = {
        id: nextNumericId(data.contacts),
        name: input.name.trim(),
        company: input.company?.trim() || null,
        phone: input.phone.trim(),
        email: input.email?.trim() || null,
        role: input.role,
        address: input.address.trim(),
        province: input.province,
        notes: input.notes?.trim() || null,
        created_at: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, contacts: [newItem, ...prev.contacts] }));
      return newItem;
    },
    [data.contacts],
  );

  const updateContact = useCallback((id: number, input: Partial<Contact>): Contact => {
    let updatedItem!: Contact;
    setData((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) => {
        if (c.id !== id) return c;
        updatedItem = {
          ...c,
          ...input,
          name: input.name !== undefined ? input.name.trim() : c.name,
          company: input.company !== undefined ? (input.company?.trim() || null) : c.company,
          email: input.email !== undefined ? (input.email?.trim() || null) : c.email,
          notes: input.notes !== undefined ? (input.notes?.trim() || null) : c.notes,
        };
        return updatedItem;
      }),
    }));
    return updatedItem;
  }, []);

  const deleteContact = useCallback((id: number) => {
    setData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
    }));
  }, []);

  // ---------------- DRIVERS ----------------
  const createDriver = useCallback(
    (input: {
      name: string;
      phone: string;
      email?: string;
      license_number: string;
      license_class: string;
      region: string;
      vehicle_id?: number | null;
      status: DriverStatus;
    }): Driver => {
      const id = nextNumericId(data.drivers);
      const newDriver: Driver = {
        id,
        code: `TX-${String(id).padStart(3, '0')}`,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || null,
        license_number: input.license_number.trim(),
        license_class: input.license_class,
        region: input.region,
        vehicle_id: input.vehicle_id ?? null,
        status: input.status,
        rating: 4.8,
        completed_orders: 0,
        joined_at: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, drivers: [...prev.drivers, newDriver] }));
      return newDriver;
    },
    [data.drivers],
  );

  const updateDriver = useCallback((id: number, input: Partial<Driver>): Driver => {
    let updated!: Driver;
    setData((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => {
        if (d.id !== id) return d;
        updated = { ...d, ...input };
        return updated;
      }),
    }));
    return updated;
  }, []);

  const deleteDriver = useCallback((id: number) => {
    setData((prev) => ({
      ...prev,
      drivers: prev.drivers.filter((d) => d.id !== id),
      orders: prev.orders.map((o) => (o.driver_id === id ? { ...o, driver_id: null } : o)),
    }));
  }, []);

  // ---------------- VEHICLES ----------------
  const createVehicle = useCallback(
    (input: {
      plate_number: string;
      type: string;
      brand: string;
      max_weight_kg: number;
      volume_m3: number;
      fuel_type: string;
      last_maintenance?: string;
      status: VehicleStatus;
      notes?: string;
    }): Vehicle => {
      const plate = input.plate_number.trim().toUpperCase();
      if (data.vehicles.some((v) => v.plate_number.toUpperCase() === plate)) {
        throw new Error(`Biển số xe ${plate} đã tồn tại trong hệ thống.`);
      }
      const newVehicle: Vehicle = {
        id: nextNumericId(data.vehicles),
        plate_number: plate,
        type: input.type.trim(),
        brand: input.brand.trim(),
        max_weight_kg: Math.max(10, Number(input.max_weight_kg) || 1000),
        volume_m3: Math.max(0.1, Number(input.volume_m3) || 5),
        fuel_type: input.fuel_type,
        last_maintenance: input.last_maintenance || new Date().toISOString().slice(0, 10),
        status: input.status,
        notes: input.notes?.trim() || null,
        created_at: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, vehicles: [...prev.vehicles, newVehicle] }));
      return newVehicle;
    },
    [data.vehicles],
  );

  const updateVehicle = useCallback((id: number, input: Partial<Vehicle>): Vehicle => {
    let updated!: Vehicle;
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => {
        if (v.id !== id) return v;
        updated = {
          ...v,
          ...input,
          plate_number:
            input.plate_number !== undefined ? input.plate_number.trim().toUpperCase() : v.plate_number,
        };
        return updated;
      }),
    }));
    return updated;
  }, []);

  const deleteVehicle = useCallback((id: number) => {
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== id),
      drivers: prev.drivers.map((d) => (d.vehicle_id === id ? { ...d, vehicle_id: null } : d)),
      orders: prev.orders.map((o) => (o.vehicle_id === id ? { ...o, vehicle_id: null } : o)),
    }));
  }, []);

  // ---------------- WAREHOUSES ----------------
  const createWarehouse = useCallback(
    (input: {
      name: string;
      province: string;
      address: string;
      manager_name: string;
      phone: string;
      capacity_units: number;
      area_sqm: number;
      status: 'active' | 'maintenance';
    }): Warehouse => {
      const prov = findProvince(input.province);
      const id = nextNumericId(data.warehouses);
      const newWh: Warehouse = {
        id,
        code: `HUB-${prov.code}-${String(id).padStart(2, '0')}`,
        name: input.name.trim(),
        province: input.province,
        address: input.address.trim(),
        manager_name: input.manager_name.trim() || 'Chưa phân công',
        phone: input.phone.trim(),
        capacity_units: Math.max(10, Number(input.capacity_units) || 300),
        current_load: 0,
        area_sqm: Math.max(100, Number(input.area_sqm) || 1500),
        lat: prov.lat,
        lng: prov.lng,
        status: input.status,
        created_at: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, warehouses: [...prev.warehouses, newWh] }));
      return newWh;
    },
    [data.warehouses],
  );

  const updateWarehouse = useCallback((id: number, input: Partial<Warehouse>): Warehouse => {
    let updated!: Warehouse;
    setData((prev) => ({
      ...prev,
      warehouses: prev.warehouses.map((w) => {
        if (w.id !== id) return w;
        const nextProv = input.province ? findProvince(input.province) : null;
        updated = {
          ...w,
          ...input,
          lat: nextProv ? nextProv.lat : w.lat,
          lng: nextProv ? nextProv.lng : w.lng,
        };
        return updated;
      }),
    }));
    return updated;
  }, []);

  const deleteWarehouse = useCallback((id: number) => {
    setData((prev) => ({
      ...prev,
      warehouses: prev.warehouses.filter((w) => w.id !== id),
      orders: prev.orders.map((o) => (o.warehouse_id === id ? { ...o, warehouse_id: null } : o)),
    }));
  }, []);

  const recordWarehouseMovement = useCallback(
    (warehouseId: number, input: WarehouseMovementInput) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const wh = prev.warehouses.find((w) => w.id === warehouseId);
        if (!wh) return prev;
        const qty = Math.max(1, Number(input.quantity) || 1);
        const note =
          input.note?.trim() ||
          (input.action === 'inbound' ? 'Quét mã nhập kho phân loại' : 'Xuất kho bàn giao vận chuyển');

        let trackingCode: string | null = null;
        let nextOrders = prev.orders;
        if (input.order_id) {
          const order = prev.orders.find((o) => o.id === input.order_id);
          if (order) {
            trackingCode = order.tracking_code;
            const nextStatus: OrderStatus = input.action === 'inbound' ? 'in_warehouse' : 'in_transit';
            const nextProgress = input.action === 'inbound' ? 28 : 48;
            const newEv: OrderEvent = {
              id: nextEventId(prev.orders),
              order_id: order.id,
              status: nextStatus,
              title: input.action === 'inbound' ? `Nhập kho: ${wh.name}` : `Xuất kho: ${wh.name}`,
              description: `${note} (Thực hiện bởi: ${input.operator_name})`,
              location: wh.name,
              lat: wh.lat,
              lng: wh.lng,
              created_at: now,
            };
            nextOrders = prev.orders.map((o) =>
              o.id === order.id
                ? {
                    ...o,
                    warehouse_id: warehouseId,
                    status: nextStatus,
                    progress_pct: nextProgress,
                    current_location: wh.name,
                    current_lat: wh.lat,
                    current_lng: wh.lng,
                    updated_at: now,
                    events: [newEv, ...(o.events ?? [])],
                  }
                : o,
            );
          }
        }

        const nextLoad =
          input.action === 'inbound'
            ? Math.min(wh.capacity_units, wh.current_load + qty)
            : Math.max(0, wh.current_load - qty);

        const newLog: WarehouseLog = {
          id: nextNumericId(prev.warehouseLogs),
          warehouse_id: warehouseId,
          order_id: input.order_id ?? null,
          tracking_code: trackingCode,
          action: input.action,
          quantity: qty,
          operator_name: input.operator_name.trim() || 'Nhân viên kho',
          note,
          created_at: now,
        };

        return {
          ...prev,
          warehouses: prev.warehouses.map((w) =>
            w.id === warehouseId ? { ...w, current_load: nextLoad } : w,
          ),
          orders: nextOrders,
          warehouseLogs: [newLog, ...prev.warehouseLogs],
        };
      });

      pushNotif(
        input.action === 'inbound' ? 'Phiếu nhập kho mới' : 'Phiếu xuất kho mới',
        `Số lượng: ${input.quantity} kiện`,
        'info',
      );
    },
    [pushNotif],
  );

  // ---------------- RATES ----------------
  const updateShippingRate = useCallback((serviceType: ServiceType, patch: Partial<ShippingRate>) => {
    setData((prev) => ({
      ...prev,
      rates: prev.rates.map((r) =>
        r.service_type === serviceType ? { ...r, ...patch } : r,
      ),
    }));
  }, []);

  // ---------------- GPS SIMULATOR ----------------
  const stepSimulationOnce = useCallback((): number => {
    let ticked = 0;
    const now = new Date().toISOString();
    setData((prev) => {
      let evCounter = nextEventId(prev.orders);
      const nextOrders = prev.orders.map((order) => {
        if (order.status !== 'in_transit' && order.status !== 'out_for_delivery') return order;
        ticked += 1;
        const delta = 3 + Math.random() * 5;
        let nextProgress = Number((order.progress_pct + delta).toFixed(1));
        let nextStatus: OrderStatus = order.status;
        const events = [...(order.events ?? [])];

        if (order.status === 'in_transit' && nextProgress >= 85) {
          nextStatus = 'out_for_delivery';
          const pt = interpolateRoute(
            order.sender_province,
            order.receiver_province,
            Math.min(nextProgress, 95),
          );
          events.unshift({
            id: evCounter++,
            order_id: order.id,
            status: 'out_for_delivery',
            title: 'Đã tới điểm đích — Đang giao hàng',
            description: `Bưu kiện ${order.tracking_code} đã vào khu vực phát hàng tại ${order.receiver_province}.`,
            location: pt.locationLabel,
            lat: pt.lat,
            lng: pt.lng,
            created_at: now,
          });
        } else if (order.status === 'out_for_delivery' && nextProgress >= 99) {
          nextStatus = 'in_transit';
          nextProgress = 22;
        }

        nextProgress = Math.min(98, nextProgress);
        const pt = interpolateRoute(order.sender_province, order.receiver_province, nextProgress);
        return {
          ...order,
          status: nextStatus,
          progress_pct: nextProgress,
          current_lat: pt.lat,
          current_lng: pt.lng,
          current_location: pt.locationLabel,
          updated_at: now,
          events,
        };
      });
      return ticked > 0 ? { ...prev, orders: nextOrders } : prev;
    });
    return ticked;
  }, []);

  useEffect(() => {
    if (!simulationEnabled) return;
    const id = window.setInterval(() => {
      stepSimulationOnce();
    }, 8000);
    return () => window.clearInterval(id);
  }, [simulationEnabled, stepSimulationOnce]);

  // ---------------- BACKUP / RESET ----------------
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const exportBackupJson = useCallback(() => serializeBackup(data), [data]);
  const importBackupJson = useCallback(
    (text: string) => {
      const parsed = parseBackupJson(text);
      saveAllStoreData(parsed);
      setData(parsed);
      pushNotif('Khôi phục dữ liệu thành công', `Đã nạp ${parsed.orders.length} đơn hàng từ tệp sao lưu.`, 'success');
    },
    [pushNotif],
  );
  const resetDemoData = useCallback(() => {
    const fresh = resetStoreToSeed();
    setData(fresh);
    setNotifications([]);
    pushNotif('Đã khôi phục dữ liệu mẫu', `${fresh.orders.length} đơn hàng & dữ liệu chuẩn đã được tạo lại.`, 'info');
  }, [pushNotif]);

  const value: LogisticsContextValue = {
    orders,
    contacts,
    drivers,
    vehicles,
    warehouses,
    warehouseLogs,
    rates: data.rates,
    dashboard,
    notifications,
    simulationEnabled,
    lastSavedAt,
    getOrderById,
    lookupOrders,
    getAnalytics,
    createOrder,
    updateOrder,
    deleteOrder,
    createContact,
    updateContact,
    deleteContact,
    createDriver,
    updateDriver,
    deleteDriver,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    createWarehouse,
    updateWarehouse,
    deleteWarehouse,
    recordWarehouseMovement,
    updateShippingRate,
    setSimulationEnabled,
    stepSimulationOnce,
    clearNotifications,
    exportBackupJson,
    importBackupJson,
    resetDemoData,
  };

  return <LogisticsContext.Provider value={value}>{children}</LogisticsContext.Provider>;
}

export function useLogistics(): LogisticsContextValue {
  const ctx = useContext(LogisticsContext);
  if (!ctx) throw new Error('useLogistics must be used inside <LogisticsProvider>');
  return ctx;
}
