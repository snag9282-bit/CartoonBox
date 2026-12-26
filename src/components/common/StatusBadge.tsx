import { ORDER_STATUS_META, SERVICE_TYPE_META } from '../../utils/format';
import type { OrderStatus, ServiceType } from '../../types/logistics';

export function StatusBadge({ status, short = false }: { status: OrderStatus; short?: boolean }) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass} ${
          status === 'in_transit' || status === 'out_for_delivery' ? 'animate-pulse' : ''
        }`}
      />
      {short ? meta.shortLabel : meta.label}
    </span>
  );
}

export function ServiceBadge({ service }: { service: ServiceType }) {
  const meta = SERVICE_TYPE_META[service] ?? SERVICE_TYPE_META.standard;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
