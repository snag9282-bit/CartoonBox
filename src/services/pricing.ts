import { findProvince, getDistanceKm, getShippingZone, type ShippingZone } from './geo.ts';
import type { ServiceType, ShippingQuote, ShippingRate } from '../types/logistics.ts';

export interface CalculateShippingInput {
  from_province: string;
  to_province: string;
  weight_kg: number;
  length_cm?: number;
  width_cm?: number;
  height_cm?: number;
  cod_amount?: number;
  declared_value?: number;
  fragile?: boolean;
  service_type: ServiceType;
}

const ZONE_LABELS: Record<ShippingZone, string> = {
  same_province: 'Nội tỉnh / Thành phố',
  same_region: 'Liên tỉnh cùng miền',
  cross_region: 'Liên miền (Bắc - Trung - Nam)',
};

function getEstimatedHours(serviceType: ServiceType, zone: ShippingZone): number {
  if (serviceType === 'same_day') {
    return zone === 'same_province' ? 5 : zone === 'same_region' ? 12 : 24;
  }
  if (serviceType === 'express') {
    return zone === 'same_province' ? 10 : zone === 'same_region' ? 24 : 42;
  }
  if (serviceType === 'freight') {
    return zone === 'same_province' ? 24 : zone === 'same_region' ? 48 : 96;
  }
  return zone === 'same_province' ? 24 : zone === 'same_region' ? 48 : 84;
}

export function calculateShippingFee(
  input: CalculateShippingInput,
  rate: ShippingRate,
): ShippingQuote {
  const from = findProvince(input.from_province);
  const to = findProvince(input.to_province);
  const zone = getShippingZone(from.name, to.name);
  const distanceKm = getDistanceKm(from.lat, from.lng, to.lat, to.lng);

  const actualWeight = Math.max(0.1, Number(input.weight_kg) || 0.5);
  const length = Math.max(0, Number(input.length_cm) || 0);
  const width = Math.max(0, Number(input.width_cm) || 0);
  const height = Math.max(0, Number(input.height_cm) || 0);

  const volumetricWeight =
    length > 0 && width > 0 && height > 0
      ? Number(((length * width * height) / 5000).toFixed(2))
      : 0;
  const chargeableWeight = Number(Math.max(actualWeight, volumetricWeight, 0.5).toFixed(2));

  const baseFee =
    zone === 'same_province'
      ? rate.base_same_province
      : zone === 'same_region'
        ? rate.base_same_region
        : rate.base_cross_region;

  // First 2 kg included; extra billed in 0.5 kg steps
  const extraKg = Math.max(0, chargeableWeight - 2);
  const billedExtraSteps = Math.ceil(extraKg * 2) / 2;
  const extraWeightFee = Math.round(billedExtraSteps * rate.per_kg_fee);

  const codAmount = Math.max(0, Number(input.cod_amount) || 0);
  const codFee =
    codAmount > 0
      ? Math.max(rate.cod_min_fee, Math.round((codAmount * rate.cod_rate_pct) / 100))
      : 0;

  const declaredValue = Math.max(0, Number(input.declared_value) || 0);
  const insuranceFee =
    declaredValue > 1_000_000
      ? Math.round((declaredValue * rate.insurance_rate_pct) / 100)
      : 0;

  const fragileFee = input.fragile ? rate.fragile_fee : 0;

  const subtotal = baseFee + extraWeightFee + codFee + insuranceFee + fragileFee;
  const vat = Math.round(subtotal * 0.08);
  const totalFee = Math.round((subtotal + vat) / 500) * 500;

  const etaText =
    zone === 'same_province'
      ? rate.eta_same_province
      : zone === 'same_region'
        ? rate.eta_same_region
        : rate.eta_cross_region;

  const etaHours = getEstimatedHours(rate.service_type, zone);
  const estimatedDelivery = new Date(Date.now() + etaHours * 3600 * 1000).toISOString();

  return {
    service_type: rate.service_type,
    service_label: rate.label,
    zone,
    zone_label: ZONE_LABELS[zone],
    distance_km: distanceKm,
    actual_weight_kg: actualWeight,
    volumetric_weight_kg: volumetricWeight,
    chargeable_weight_kg: chargeableWeight,
    base_fee: baseFee,
    extra_weight_fee: extraWeightFee,
    cod_fee: codFee,
    insurance_fee: insuranceFee,
    fragile_fee: fragileFee,
    subtotal,
    vat,
    total_fee: totalFee,
    eta_text: etaText,
    estimated_delivery_iso: estimatedDelivery,
  };
}

export function calculateAllComparisons(
  input: Omit<CalculateShippingInput, 'service_type'>,
  rates: ShippingRate[],
): ShippingQuote[] {
  const order: ServiceType[] = ['standard', 'express', 'same_day', 'freight'];
  const sorted = [...rates].sort(
    (a, b) => order.indexOf(a.service_type) - order.indexOf(b.service_type),
  );
  return sorted.map((rate) =>
    calculateShippingFee({ ...input, service_type: rate.service_type }, rate),
  );
}
