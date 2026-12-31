import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';
import 'leaflet.heat';
import { STATUS_META } from '../../utils/constants';

export const DEFAULT_CENTER = [18.5204, 73.8567];

export function createStatusMarkerIcon(status, isHighPriority = false) {
  const hex = STATUS_META[status]?.hex || '#ef4444';
  const pulseRing = isHighPriority
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${hex};opacity:0.65;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : '';

  return L.divIcon({
    className: 'custom-civic-pin',
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        ${pulseRing}
        <div style="
          width:22px;height:22px;border-radius:9999px 9999px 9999px 0;
          transform:rotate(-45deg);
          background:${hex};
          border:2.5px solid #ffffff;
          box-shadow:0 4px 12px rgba(0,0,0,0.45);
          display:flex;align-items:center;justify-content:center;
        ">
          <div style="width:7px;height:7px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div>
        </div>
      </div>
    `,
    iconSize: [28, 32],
    iconAnchor: [14, 30],
    popupAnchor: [0, -28],
  });
}

export function createUserLocationIcon() {
  return L.divIcon({
    className: 'user-gps-marker',
    html: `
      <div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:-8px;border-radius:9999px;background:rgba(34,211,238,0.28);border:1.5px solid #22d3ee;"></span>
        <span style="width:12px;height:12px;border-radius:9999px;background:#06b6d4;border:2.5px solid #ffffff;box-shadow:0 0 12px #22d3ee;"></span>
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export function createPinSelectorIcon() {
  return L.divIcon({
    className: 'pin-selector-marker',
    html: `
      <div style="position:relative;width:32px;height:36px;display:flex;align-items:center;justify-content:center;">
        <div style="
          width:26px;height:26px;border-radius:9999px 9999px 9999px 0;
          transform:rotate(-45deg);
          background:linear-gradient(135deg,#2563eb,#06b6d4);
          border:3px solid #ffffff;
          box-shadow:0 6px 16px rgba(6,182,212,0.55);
        "></div>
      </div>
    `,
    iconSize: [32, 36],
    iconAnchor: [16, 34],
  });
}

export function getTileConfig(style = 'osm') {
  if (style === 'dark') {
    return {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
      className: 'dark-map-tiles',
    };
  }
  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    className: '',
  };
}
