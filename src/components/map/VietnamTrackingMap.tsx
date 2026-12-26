import { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { Order, Warehouse } from '../../types/logistics';
import { ORDER_STATUS_META } from '../../utils/format';

// Bounding box for Vietnam mainland & nearby islands
const LAT_MIN = 8.3;
const LAT_MAX = 23.6;
const LNG_MIN = 101.8;
const LNG_MAX = 112.5;
const SVG_W = 500;
const SVG_H = 620;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (SVG_W - 60) + 30;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (SVG_H - 60) + 30;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

// Accurate simplified polygon of Vietnam S-curve outline in [lat, lng]
const VIETNAM_BORDER: Array<[number, number]> = [
  [23.38, 105.32], [22.95, 106.75], [21.55, 107.98], [20.85, 106.85],
  [20.25, 106.56], [19.45, 105.85], [18.35, 106.05], [17.48, 106.64],
  [16.82, 107.18], [16.48, 107.62], [16.06, 108.25], [15.14, 108.88],
  [14.12, 109.25], [13.25, 109.32], [12.24, 109.24], [11.55, 109.04],
  [10.92, 108.16], [10.35, 107.12], [9.52, 106.55], [8.58, 104.88],
  [9.25, 104.78], [10.22, 104.48], [10.95, 105.45], [11.65, 106.05],
  [12.32, 107.55], [13.82, 107.52], [14.75, 107.56], [15.65, 107.28],
  [16.62, 106.52], [17.55, 105.78], [18.42, 105.12], [19.35, 104.05],
  [20.38, 104.25], [21.45, 103.05], [22.45, 102.32], [22.82, 103.98],
];

const LANDMARK_LABELS: Array<{ label: string; lat: number; lng: number; align?: 'start' | 'end' }> = [
  { label: 'Hà Nội', lat: 21.03, lng: 105.85, align: 'start' },
  { label: 'Hải Phòng', lat: 20.84, lng: 106.69, align: 'start' },
  { label: 'Nghệ An', lat: 18.68, lng: 105.68, align: 'end' },
  { label: 'Huế', lat: 16.46, lng: 107.59, align: 'end' },
  { label: 'Đà Nẵng', lat: 16.05, lng: 108.2, align: 'start' },
  { label: 'Nha Trang', lat: 12.24, lng: 109.2, align: 'start' },
  { label: 'Đà Lạt', lat: 11.94, lng: 108.46, align: 'end' },
  { label: 'TP.HCM', lat: 10.78, lng: 106.7, align: 'start' },
  { label: 'Cần Thơ', lat: 10.04, lng: 105.75, align: 'end' },
];

export function VietnamTrackingMap({
  orders,
  warehouses,
  selectedOrderId,
  onSelectOrder,
}: {
  orders: Order[];
  warehouses: Warehouse[];
  selectedOrderId: number | null;
  onSelectOrder: (order: Order) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<Order | null>(null);

  const polygonPoints = VIETNAM_BORDER.map(([lat, lng]) => {
    const p = project(lat, lng);
    return `${p.x},${p.y}`;
  }).join(' ');

  const phuQuoc = project(10.22, 103.98);
  const hoangSa = project(16.55, 111.65);
  const truongSa = project(10.65, 111.9);

  return (
    <div className="relative h-full min-h-[460px] w-full rounded-2xl border border-brand-100 bg-gradient-to-b from-[#EFF6FF] via-[#F4F9FF] to-[#E0F0FF] overflow-hidden select-none">
      {/* Subtle grid background */}
      <svg
        className="absolute inset-0 h-full w-full pointer-events-none opacity-45"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#BFDBFE" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#map-grid)" />
      </svg>

      {/* Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
          className="h-8 w-8 rounded-xl bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-brand-700 hover:border-brand-300 transition-colors"
          title="Phóng to"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
          className="h-8 w-8 rounded-xl bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-brand-700 hover:border-brand-300 transition-colors"
          title="Thu nhỏ"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          className="h-8 w-8 rounded-xl bg-white/95 border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-brand-700 hover:border-brand-300 transition-colors"
          title="Đặt lại"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Title overlay */}
      <div className="absolute top-3 left-3 z-20 max-w-[calc(100%-56px)] rounded-xl bg-white/90 backdrop-blur-sm border border-brand-100 px-3 py-2 shadow-sm">
        <p className="text-xs font-bold text-brand-900">Bản đồ hành trình Việt Nam</p>
        <p className="text-[11px] text-slate-500">
          {orders.length} vận đơn đang hoạt động • {warehouses.length} kho hub
        </p>
      </div>

      {/* Interactive SVG Map */}
      <div className="w-full h-full flex items-center justify-center overflow-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full max-h-[620px] transition-transform duration-300 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <defs>
            <linearGradient id="vnLand" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <filter id="landShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#1E40AF" floodOpacity="0.12" />
            </filter>
          </defs>

          {/* Vietnam Mainland */}
          <polygon
            points={polygonPoints}
            fill="url(#vnLand)"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinejoin="round"
            filter="url(#landShadow)"
          />

          {/* Phu Quoc */}
          <ellipse cx={phuQuoc.x} cy={phuQuoc.y} rx="4" ry="7" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.2" />

          {/* Archipelagos */}
          <g opacity="0.85">
            <circle cx={hoangSa.x} cy={hoangSa.y} r="3" fill="#93C5FD" />
            <circle cx={hoangSa.x + 8} cy={hoangSa.y + 4} r="2" fill="#93C5FD" />
            <text x={hoangSa.x} y={hoangSa.y + 15} textAnchor="middle" fontSize="8.5" fill="#1E40AF" fontWeight="600">
              QĐ. Hoàng Sa
            </text>
            <circle cx={truongSa.x} cy={truongSa.y} r="2.5" fill="#93C5FD" />
            <circle cx={truongSa.x + 7} cy={truongSa.y - 4} r="2" fill="#93C5FD" />
            <text x={truongSa.x} y={truongSa.y + 14} textAnchor="middle" fontSize="8.5" fill="#1E40AF" fontWeight="600">
              QĐ. Trường Sa
            </text>
          </g>

          {/* Sea label */}
          <text x={385} y={320} fontSize="12" fill="#60A5FA" fontWeight="700" opacity="0.45" letterSpacing="3">
            BIỂN ĐÔNG
          </text>

          {/* City landmark labels */}
          {LANDMARK_LABELS.map((c) => {
            const p = project(c.lat, c.lng);
            const dx = c.align === 'end' ? -7 : 7;
            return (
              <g key={c.label} className="pointer-events-none">
                <circle cx={p.x} cy={p.y} r="2.2" fill="#94A3B8" />
                <text
                  x={p.x + dx}
                  y={p.y + 3}
                  textAnchor={c.align === 'end' ? 'end' : 'start'}
                  fontSize="8.8"
                  fill="#475569"
                  fontWeight="600"
                >
                  {c.label}
                </text>
              </g>
            );
          })}

          {/* Route Paths */}
          {orders.map((order) => {
            const pts = order.route ?? [];
            if (pts.length < 2) return null;
            const isSelected = order.id === selectedOrderId;
            const d = pts
              .map((pt, idx) => {
                const p = project(pt.lat, pt.lng);
                return `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`;
              })
              .join(' ');

            return (
              <g key={`route-${order.id}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? '#0052CC' : '#93C5FD'}
                  strokeWidth={isSelected ? 3.2 : 1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isSelected ? 0.95 : 0.45}
                  className={isSelected ? 'route-line-animated' : ''}
                />
                {isSelected && (
                  <>
                    <circle
                      cx={project(pts[0].lat, pts[0].lng).x}
                      cy={project(pts[0].lat, pts[0].lng).y}
                      r="5"
                      fill="#FFFFFF"
                      stroke="#0052CC"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={project(pts[pts.length - 1].lat, pts[pts.length - 1].lng).x}
                      cy={project(pts[pts.length - 1].lat, pts[pts.length - 1].lng).y}
                      r="5.5"
                      fill="#10B981"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Warehouse Hub Markers */}
          {warehouses.map((wh) => {
            const p = project(wh.lat, wh.lng);
            return (
              <g key={`wh-${wh.id}`} className="pointer-events-none">
                <rect
                  x={p.x - 5}
                  y={p.y - 5}
                  width={10}
                  height={10}
                  rx={2.5}
                  fill="#0F2557"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
              </g>
            );
          })}

          {/* Active Order GPS Markers */}
          {orders.map((order) => {
            const p = project(order.current_lat, order.current_lng);
            const isSelected = order.id === selectedOrderId;
            const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.in_transit;
            const isMoving = order.status === 'in_transit' || order.status === 'out_for_delivery';

            return (
              <g
                key={`marker-${order.id}`}
                transform={`translate(${p.x}, ${p.y})`}
                className="cursor-pointer"
                onClick={() => onSelectOrder(order)}
                onMouseEnter={() => setHovered(order)}
                onMouseLeave={() => setHovered(null)}
              >
                {(isSelected || isMoving) && (
                  <circle
                    r={isSelected ? 11 : 7}
                    fill={meta.barColor}
                    opacity={isSelected ? 0.28 : 0.2}
                    className={isMoving ? 'animate-ping' : ''}
                    style={{ animationDuration: isSelected ? '1.8s' : '2.8s' }}
                  />
                )}
                <circle
                  r={isSelected ? 7.5 : 5.5}
                  fill={meta.barColor}
                  stroke="#FFFFFF"
                  strokeWidth={isSelected ? 2.5 : 1.8}
                />
                {isSelected && (
                  <circle r="2.2" fill="#FFFFFF" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Hover Tooltip */}
      {hovered && (
        <div className="absolute bottom-14 left-3 z-20 rounded-xl bg-slate-900/92 text-white px-3.5 py-2.5 shadow-xl max-w-[260px] pointer-events-none">
          <p className="text-xs font-bold font-mono text-sky-300">{hovered.tracking_code}</p>
          <p className="text-xs font-semibold mt-0.5 truncate">{hovered.item_name}</p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {hovered.current_location} ({Math.round(hovered.progress_pct)}%)
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-white/90 backdrop-blur-sm border border-brand-100 px-3 py-2 text-[11px] font-medium text-slate-600 shadow-sm w-fit max-w-[calc(100%-24px)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Đang vận chuyển
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" /> Đang giao hàng
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Tại kho
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#0F2557]" /> Kho hub
        </span>
      </div>
    </div>
  );
}
