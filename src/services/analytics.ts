import { buildRoutePoints } from './geo.ts';
import type {
  AnalyticsData,
  Contact,
  DashboardData,
  Driver,
  LogisticsStoreData,
  Order,
  OrderStatus,
  ServiceType,
  Vehicle,
  Warehouse,
  WarehouseLog,
} from '../types/logistics.ts';

const SERVICE_LABELS: Record<string, string> = {
  standard: 'Tiêu chuẩn',
  express: 'Giao nhanh',
  same_day: 'Hỏa tốc',
  freight: 'Hàng nặng',
};

export function enrichOrder(
  order: Order,
  drivers: Driver[],
  vehicles: Vehicle[],
  warehouses: Warehouse[],
): Order {
  const driver = order.driver_id ? drivers.find((d) => d.id === order.driver_id) : undefined;
  const vehicle = order.vehicle_id ? vehicles.find((v) => v.id === order.vehicle_id) : undefined;
  const wh = order.warehouse_id ? warehouses.find((w) => w.id === order.warehouse_id) : undefined;
  return {
    ...order,
    driver_name: driver?.name ?? null,
    driver_phone: driver?.phone ?? null,
    vehicle_plate: vehicle?.plate_number ?? null,
    vehicle_type: vehicle?.type ?? null,
    warehouse_name: wh?.name ?? null,
    warehouse_code: wh?.code ?? null,
    events: [...(order.events ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id),
    route: buildRoutePoints(order.sender_province, order.receiver_province),
  };
}

export function enrichContacts(contacts: Contact[], orders: Order[]): Contact[] {
  return contacts.map((c) => {
    const cleanPhone = c.phone.replace(/\s+/g, '');
    const sentOrders = orders.filter(
      (o) => o.sender_contact_id === c.id || o.sender_phone.replace(/\s+/g, '') === cleanPhone,
    );
    const recvOrders = orders.filter(
      (o) => o.receiver_contact_id === c.id || o.receiver_phone.replace(/\s+/g, '') === cleanPhone,
    );
    return {
      ...c,
      sent_count: sentOrders.length,
      received_count: recvOrders.length,
      total_spent: sentOrders.reduce((s, o) => s + o.total_fee, 0),
    };
  });
}

export function enrichDrivers(drivers: Driver[], vehicles: Vehicle[], orders: Order[]): Driver[] {
  return drivers.map((d) => {
    const v = d.vehicle_id ? vehicles.find((x) => x.id === d.vehicle_id) : undefined;
    const activeOrders = orders.filter(
      (o) => o.driver_id === d.id && o.status !== 'delivered' && o.status !== 'failed',
    ).length;
    return {
      ...d,
      vehicle_plate: v?.plate_number ?? null,
      vehicle_type: v?.type ?? null,
      active_orders: activeOrders,
    };
  });
}

export function enrichVehicles(vehicles: Vehicle[], drivers: Driver[], orders: Order[]): Vehicle[] {
  return vehicles.map((v) => {
    const assigned = drivers.find((d) => d.vehicle_id === v.id);
    const cargoOrders = orders.filter(
      (o) =>
        o.vehicle_id === v.id &&
        (o.status === 'picked_up' || o.status === 'in_transit' || o.status === 'out_for_delivery'),
    );
    return {
      ...v,
      assigned_driver_id: assigned?.id ?? null,
      assigned_driver_name: assigned?.name ?? null,
      current_cargo_kg: Number(cargoOrders.reduce((s, o) => s + o.weight_kg, 0).toFixed(1)),
      active_orders: cargoOrders.length,
    };
  });
}

export function enrichWarehouses(warehouses: Warehouse[], orders: Order[]): Warehouse[] {
  return warehouses.map((w) => ({
    ...w,
    stored_orders_count: orders.filter((o) => o.warehouse_id === w.id && o.status === 'in_warehouse').length,
    total_handled_orders: orders.filter((o) => o.warehouse_id === w.id).length,
  }));
}

export function enrichWarehouseLogs(logs: WarehouseLog[], warehouses: Warehouse[]): WarehouseLog[] {
  return [...logs]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    .map((l) => {
      const wh = warehouses.find((w) => w.id === l.warehouse_id);
      return {
        ...l,
        warehouse_name: wh?.name ?? 'Kho đã xóa',
        warehouse_code: wh?.code ?? '—',
      };
    });
}

export function computeDashboardData(data: LogisticsStoreData): DashboardData {
  const { orders, drivers, vehicles, warehouses } = data;
  const totalOrders = orders.length;
  const inTransit = orders.filter((o) => o.status === 'in_transit').length;
  const outForDelivery = orders.filter((o) => o.status === 'out_for_delivery').length;
  const pending = orders.filter((o) => o.status === 'pending').length;
  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const failed = orders.filter((o) => o.status === 'failed').length;
  const active = orders.filter((o) =>
    ['in_transit', 'out_for_delivery', 'picked_up', 'in_warehouse'].includes(o.status),
  ).length;

  const totalRevenue = orders.reduce((s, o) => s + o.total_fee, 0);
  const completedRevenue = orders
    .filter((o) => o.status === 'delivered')
    .reduce((s, o) => s + o.total_fee, 0);
  const pendingCod = orders
    .filter((o) => o.status !== 'delivered' && o.status !== 'failed')
    .reduce((s, o) => s + o.cod_amount, 0);
  const totalCod = orders.reduce((s, o) => s + o.cod_amount, 0);

  const deliverySuccessRate =
    delivered + failed > 0 ? Number(((delivered / (delivered + failed)) * 100).toFixed(1)) : 100;

  const totalCap = warehouses.reduce((s, w) => s + w.capacity_units, 0);
  const totalLoad = warehouses.reduce((s, w) => s + w.current_load, 0);
  const warehouseUtilization = totalCap > 0 ? Number(((totalLoad / totalCap) * 100).toFixed(1)) : 0;

  const statusCounts = new Map<OrderStatus, number>();
  for (const o of orders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1);
  }
  const statusBreakdown = Array.from(statusCounts.entries()).map(([status, count]) => ({
    status,
    count,
  }));

  const dailyMap = new Map<string, { date: string; label: string; revenue: number; orders: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    dailyMap.set(iso, { date: iso, label, revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    const dayKey = o.created_at.slice(0, 10);
    const entry = dailyMap.get(dayKey);
    if (entry) {
      entry.revenue += o.total_fee;
      entry.orders += 1;
    }
  }

  const recentOrders = [...orders]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 8)
    .map((o) => enrichOrder(o, drivers, vehicles, warehouses));

  return {
    kpis: {
      total_orders: totalOrders,
      active_orders: active,
      in_transit_orders: inTransit,
      out_for_delivery_orders: outForDelivery,
      pending_orders: pending,
      delivered_orders: delivered,
      failed_orders: failed,
      delivery_success_rate: deliverySuccessRate,
      total_revenue: totalRevenue,
      completed_revenue: completedRevenue,
      pending_cod: pendingCod,
      total_cod: totalCod,
      active_drivers: drivers.filter((d) => d.status === 'on_delivery').length,
      available_drivers: drivers.filter((d) => d.status === 'available').length,
      total_drivers: drivers.length,
      available_vehicles: vehicles.filter((v) => v.status === 'available').length,
      in_use_vehicles: vehicles.filter((v) => v.status === 'in_use').length,
      maintenance_vehicles: vehicles.filter((v) => v.status === 'maintenance').length,
      total_vehicles: vehicles.length,
      warehouse_utilization: warehouseUtilization,
    },
    status_breakdown: statusBreakdown,
    daily_trend: Array.from(dailyMap.values()),
    recent_orders: recentOrders,
    warehouses: enrichWarehouses(warehouses, orders),
  };
}

export function computeAnalyticsData(
  data: LogisticsStoreData,
  range: '7d' | '30d' | '90d' | 'all',
  service: string,
): AnalyticsData {
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 0;
  const cutoffIso = days > 0 ? new Date(Date.now() - days * 86400_000).toISOString() : '';

  const filtered = data.orders.filter((o) => {
    if (cutoffIso && o.created_at < cutoffIso) return false;
    if (service !== 'all' && o.service_type !== service) return false;
    return true;
  });

  const totalOrders = filtered.length;
  const delivered = filtered.filter((o) => o.status === 'delivered').length;
  const failed = filtered.filter((o) => o.status === 'failed').length;
  const totalRevenue = filtered.reduce((s, o) => s + o.total_fee, 0);
  const completedRevenue = filtered
    .filter((o) => o.status === 'delivered')
    .reduce((s, o) => s + o.total_fee, 0);
  const totalCod = filtered.reduce((s, o) => s + o.cod_amount, 0);
  const totalWeight = filtered.reduce((s, o) => s + o.weight_kg, 0);
  const successRate =
    delivered + failed > 0 ? Number(((delivered / (delivered + failed)) * 100).toFixed(1)) : 100;

  const chartDays = days === 0 ? 21 : Math.min(days, 30);
  const dailyMap = new Map<
    string,
    { date: string; label: string; revenue: number; cod: number; orders: number; delivered: number }
  >();
  for (let i = chartDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    dailyMap.set(iso, { date: iso, label, revenue: 0, cod: 0, orders: 0, delivered: 0 });
  }
  for (const o of filtered) {
    const iso = o.created_at.slice(0, 10);
    let entry = dailyMap.get(iso);
    if (!entry && (range === 'all' || range === '90d')) {
      const [, m, day] = iso.split('-');
      entry = { date: iso, label: `${day}/${m}`, revenue: 0, cod: 0, orders: 0, delivered: 0 };
      dailyMap.set(iso, entry);
    }
    if (entry) {
      entry.revenue += o.total_fee;
      entry.cod += o.cod_amount;
      entry.orders += 1;
      if (o.status === 'delivered') entry.delivered += 1;
    }
  }

  const serviceMap = new Map<ServiceType, { orders: number; revenue: number }>();
  for (const o of filtered) {
    const cur = serviceMap.get(o.service_type) ?? { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total_fee;
    serviceMap.set(o.service_type, cur);
  }
  const byService = Array.from(serviceMap.entries())
    .map(([service_type, val]) => ({
      service_type,
      label: SERVICE_LABELS[service_type] ?? service_type,
      orders: val.orders,
      revenue: val.revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const routeMap = new Map<string, { orders: number; revenue: number }>();
  for (const o of filtered) {
    const key = `${o.sender_province} → ${o.receiver_province}`;
    const cur = routeMap.get(key) ?? { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total_fee;
    routeMap.set(key, cur);
  }
  const topRoutes = Array.from(routeMap.entries())
    .map(([route, val]) => ({ route, orders: val.orders, revenue: val.revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const custMap = new Map<
    string,
    { name: string; phone: string; province: string; orders: number; revenue: number; cod: number }
  >();
  for (const o of filtered) {
    const key = `${o.sender_name}|${o.sender_phone}`;
    const cur = custMap.get(key) ?? {
      name: o.sender_name,
      phone: o.sender_phone,
      province: o.sender_province,
      orders: 0,
      revenue: 0,
      cod: 0,
    };
    cur.orders += 1;
    cur.revenue += o.total_fee;
    cur.cod += o.cod_amount;
    custMap.set(key, cur);
  }
  const topCustomers = Array.from(custMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const topDrivers = data.drivers
    .map((d) => {
      const dOrders = filtered.filter((o) => o.driver_id === d.id);
      return {
        id: d.id,
        code: d.code,
        name: d.name,
        region: d.region,
        rating: d.rating,
        orders: dOrders.length,
        revenue: dOrders.reduce((s, o) => s + o.total_fee, 0),
        delivered: dOrders.filter((o) => o.status === 'delivered').length,
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  return {
    range,
    service,
    summary: {
      total_orders: totalOrders,
      delivered_orders: delivered,
      failed_orders: failed,
      success_rate: successRate,
      total_revenue: totalRevenue,
      completed_revenue: completedRevenue,
      total_cod: totalCod,
      avg_order_value: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      total_weight_kg: Number(totalWeight.toFixed(1)),
    },
    daily: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    by_service: byService,
    top_routes: topRoutes,
    top_customers: topCustomers,
    top_drivers: topDrivers,
  };
}
