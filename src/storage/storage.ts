import type { LogisticsStoreData } from '../types/logistics.ts';
import { createSeedData } from './seedData.ts';

export const STORAGE_KEYS = {
  rates: 'swiftlogix_v1_rates',
  contacts: 'swiftlogix_v1_contacts',
  warehouses: 'swiftlogix_v1_warehouses',
  vehicles: 'swiftlogix_v1_vehicles',
  drivers: 'swiftlogix_v1_drivers',
  orders: 'swiftlogix_v1_orders',
  warehouseLogs: 'swiftlogix_v1_warehouse_logs',
} as const;

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readJson<T>(key: string): T | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveCollection<K extends keyof LogisticsStoreData>(
  collection: K,
  value: LogisticsStoreData[K],
): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS[collection], JSON.stringify(value));
  } catch (err) {
    console.warn(`[Storage] Không thể lưu ${collection} vào localStorage:`, err);
  }
}

export function saveAllStoreData(data: LogisticsStoreData): void {
  saveCollection('rates', data.rates);
  saveCollection('contacts', data.contacts);
  saveCollection('warehouses', data.warehouses);
  saveCollection('vehicles', data.vehicles);
  saveCollection('drivers', data.drivers);
  saveCollection('orders', data.orders);
  saveCollection('warehouseLogs', data.warehouseLogs);
}

export function loadStoreData(): LogisticsStoreData {
  const rates = readJson<LogisticsStoreData['rates']>(STORAGE_KEYS.rates);
  const contacts = readJson<LogisticsStoreData['contacts']>(STORAGE_KEYS.contacts);
  const warehouses = readJson<LogisticsStoreData['warehouses']>(STORAGE_KEYS.warehouses);
  const vehicles = readJson<LogisticsStoreData['vehicles']>(STORAGE_KEYS.vehicles);
  const drivers = readJson<LogisticsStoreData['drivers']>(STORAGE_KEYS.drivers);
  const orders = readJson<LogisticsStoreData['orders']>(STORAGE_KEYS.orders);
  const warehouseLogs = readJson<LogisticsStoreData['warehouseLogs']>(STORAGE_KEYS.warehouseLogs);

  // If core collections are missing (first visit or cleared storage), auto-seed
  if (!rates || !Array.isArray(rates) || rates.length === 0 || !warehouses || !Array.isArray(warehouses)) {
    const seeded = createSeedData();
    saveAllStoreData(seeded);
    return seeded;
  }

  return {
    rates,
    contacts: Array.isArray(contacts) ? contacts : [],
    warehouses,
    vehicles: Array.isArray(vehicles) ? vehicles : [],
    drivers: Array.isArray(drivers) ? drivers : [],
    orders: Array.isArray(orders) ? orders : [],
    warehouseLogs: Array.isArray(warehouseLogs) ? warehouseLogs : [],
  };
}

export function resetStoreToSeed(): LogisticsStoreData {
  const seeded = createSeedData();
  saveAllStoreData(seeded);
  return seeded;
}

export function serializeBackup(data: LogisticsStoreData): string {
  return JSON.stringify(
    {
      app: 'SwiftLogix VN',
      version: 1,
      exported_at: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}

export function parseBackupJson(text: string): LogisticsStoreData {
  const parsed = JSON.parse(text);
  const candidate = parsed?.data ?? parsed;

  const requiredKeys: Array<keyof LogisticsStoreData> = [
    'rates',
    'contacts',
    'warehouses',
    'vehicles',
    'drivers',
    'orders',
    'warehouseLogs',
  ];

  for (const k of requiredKeys) {
    if (!Array.isArray(candidate?.[k])) {
      throw new Error(`Tệp sao lưu không hợp lệ: thiếu danh sách "${k}".`);
    }
  }

  return {
    rates: candidate.rates,
    contacts: candidate.contacts,
    warehouses: candidate.warehouses,
    vehicles: candidate.vehicles,
    drivers: candidate.drivers,
    orders: candidate.orders,
    warehouseLogs: candidate.warehouseLogs,
  };
}
