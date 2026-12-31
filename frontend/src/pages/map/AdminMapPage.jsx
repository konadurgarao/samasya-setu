import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Polygon, Popup, TileLayer, Tooltip } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { Flame, Layers, Loader2, MapPin, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useTheme } from '../../context/ThemeContext';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES, STATUS_META } from '../../utils/constants';
import { createStatusMarkerIcon, DEFAULT_CENTER, getTileConfig } from '../../components/map/LeafletSetup';

function ClusterLayer({ complaints, enabled }) {
  const map = useMap();
  const groupRef = useRef(null);

  useEffect(() => {
    if (groupRef.current) {
      map.removeLayer(groupRef.current);
      groupRef.current = null;
    }
    if (!enabled) return;

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
    });

    complaints.forEach((c) => {
      const coords = c.location?.coordinates;
      if (!coords || coords.length !== 2) return;
      const marker = L.marker([coords[1], coords[0]], {
        icon: createStatusMarkerIcon(c.status, c.priority === 'Critical' || c.priority === 'High'),
      });
      const meta = STATUS_META[c.status] || STATUS_META.Pending;
      marker.bindPopup(`
        <div style="padding:14px;min-width:230px;font-family:Inter,sans-serif;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-family:monospace;font-weight:700;color:#67e8f9;font-size:12px;">${c.complaintId}</span>
            <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:${meta.hex}25;color:${meta.hex};border:1px solid ${meta.hex}55;">${c.status}</span>
          </div>
          <div style="font-weight:700;font-size:13px;color:#fff;margin-bottom:6px;">${c.title}</div>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.5;margin-bottom:10px;">
            <div><b>Category:</b> ${c.category}</div>
            <div><b>Priority:</b> ${c.priority}</div>
            <div><b>Ward:</b> ${c.ward?.name || 'Unassigned'}</div>
            <div><b>Date:</b> ${new Date(c.createdAt).toLocaleDateString()}</div>
          </div>
          <a href="/admin/complaints?search=${encodeURIComponent(c.complaintId)}"
             style="display:block;text-align:center;padding:7px 10px;border-radius:10px;background:linear-gradient(90deg,#2563eb,#06b6d4);color:#fff;font-size:12px;font-weight:600;text-decoration:none;">
            Open Management Console →
          </a>
        </div>
      `);
      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);
    groupRef.current = clusterGroup;

    return () => {
      if (groupRef.current) {
        map.removeLayer(groupRef.current);
      }
    };
  }, [complaints, enabled, map]);

  return null;
}

function HeatmapLayer({ complaints, enabled }) {
  const map = useMap();
  const heatRef = useRef(null);

  useEffect(() => {
    if (heatRef.current) {
      map.removeLayer(heatRef.current);
      heatRef.current = null;
    }
    if (!enabled || !complaints.length || typeof L.heatLayer !== 'function') return;

    const points = complaints
      .filter((c) => c.location?.coordinates?.length === 2)
      .map((c) => {
        const weight = c.priority === 'Critical' ? 1.0 : c.priority === 'High' ? 0.85 : c.status === 'Resolved' ? 0.35 : 0.65;
        return [c.location.coordinates[1], c.location.coordinates[0], weight];
      });

    if (!points.length) return;
    const layer = L.heatLayer(points, {
      radius: 32,
      blur: 22,
      maxZoom: 16,
      gradient: { 0.2: '#06b6d4', 0.45: '#3b82f6', 0.7: '#f97316', 1.0: '#ef4444' },
    }).addTo(map);

    heatRef.current = layer;
    return () => {
      if (heatRef.current) map.removeLayer(heatRef.current);
    };
  }, [complaints, enabled, map]);

  return null;
}

export default function AdminMapPage({ wardViewDefault = false }) {
  const { isDark } = useTheme();
  const [complaints, setComplaints] = useState([]);
  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);

  const [wardFilter, setWardFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [showClusters, setShowClusters] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showWards, setShowWards] = useState(true);
  const [tileMode, setTileMode] = useState(isDark ? 'dark' : 'osm');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (wardFilter !== 'All') params.append('ward', wardFilter);
      if (categoryFilter !== 'All') params.append('category', categoryFilter);
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (priorityFilter !== 'All') params.append('priority', priorityFilter);

      const [mapRes, wardRes] = await Promise.all([
        api.get(`/complaints/map?${params.toString()}`),
        api.get('/wards'),
      ]);
      setComplaints(mapRes.data?.complaints || []);
      setWards(wardRes.data?.wards || []);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [wardFilter, categoryFilter, statusFilter, priorityFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const tile = getTileConfig(tileMode);
  const unresolvedCount = complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
  const highPriorityCount = complaints.filter((c) => ['High', 'Critical'].includes(c.priority)).length;

  return (
    <DashboardLayout
      title={wardViewDefault ? 'Ward-Wise Geospatial Command' : 'Admin Geographic Intelligence Map'}
      subtitle="Clustered markers, density heatmap, high-priority hotspots & ward boundary telemetry"
    >
      <div className="space-y-4">
        {/* Controls & Filters */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#287C78] mr-1" />
            <select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="smart-input w-auto py-1.5 text-xs">
              <option value="All">All Wards</option>
              {wards.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>

            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="smart-input w-auto py-1.5 text-xs">
              <option value="All">All Categories</option>
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="smart-input w-auto py-1.5 text-xs">
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="smart-input w-auto py-1.5 text-xs">
              <option value="All">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowClusters((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                showClusters ? 'bg-[#287C78] text-white border-[#287C78]' : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Clusters
            </button>
            <button
              onClick={() => setShowHeatmap((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                showHeatmap ? 'bg-orange-500 text-white border-orange-400' : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Heatmap
            </button>
            <button
              onClick={() => setShowWards((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                showWards ? 'bg-blue-600 text-white border-blue-500' : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Ward Boundaries
            </button>
            <button
              onClick={() => setTileMode((m) => (m === 'dark' ? 'osm' : 'dark'))}
              className="px-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-[#287C78]/25"
            >
              {tileMode === 'dark' ? 'Light Tiles' : 'Dark Tiles'}
            </button>
          </div>
        </div>

        {/* Map + Ward Intelligence Split */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
          <div className="xl:col-span-3 h-[580px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#287C78]/25 relative shadow-xl">
            {loading && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] glass-panel px-4 py-1.5 rounded-full text-xs text-[#287C78] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Syncing GIS data...
              </div>
            )}

            <MapContainer center={DEFAULT_CENTER} zoom={12} className="h-full w-full" scrollWheelZoom>
              <TileLayer key={tileMode} url={tile.url} attribution={tile.attribution} className={tile.className} />
              <ClusterLayer complaints={complaints} enabled={showClusters} />
              <HeatmapLayer complaints={complaints} enabled={showHeatmap} />

              {/* Ward Boundary GeoJSON Polygons */}
              {showWards &&
                wards.map((w) => {
                  const ring = w.boundary?.coordinates?.[0];
                  if (!ring || ring.length < 3) return null;
                  const positions = ring.map(([lng, lat]) => [lat, lng]);
                  const rate = w.stats?.resolutionRate || 0;
                  const strokeColor = rate >= 60 ? '#10b981' : rate >= 35 ? '#06b6d4' : '#f59e0b';

                  return (
                    <Polygon
                      key={w._id}
                      positions={positions}
                      pathOptions={{
                        color: strokeColor,
                        weight: 2,
                        fillColor: strokeColor,
                        fillOpacity: 0.14,
                      }}
                    >
                      <Tooltip sticky>
                        <div className="text-xs font-semibold">
                          {w.code}: {w.name} ({rate}% resolved)
                        </div>
                      </Tooltip>
                      <Popup>
                        <div className="p-3.5 space-y-1.5 min-w-[210px]">
                          <p className="text-xs font-bold text-[#287C78]">{w.code} — {w.name}</p>
                          <p className="text-[11px] text-slate-300">Zone: {w.zone}</p>
                          <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                            <div>Total: <b className="text-white">{w.stats?.total || 0}</b></div>
                            <div>Resolved: <b className="text-emerald-400">{w.stats?.resolved || 0}</b></div>
                            <div>Pending: <b className="text-rose-400">{w.stats?.pending || 0}</b></div>
                            <div>Rate: <b className="text-[#287C78]">{rate}%</b></div>
                          </div>
                        </div>
                      </Popup>
                    </Polygon>
                  );
                })}
            </MapContainer>
          </div>

          {/* Right Panel: Live Summary & Ward-Wise Stats */}
          <div className="space-y-4">
            <div className="glass-card rounded-2xl p-4 space-y-3">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#287C78]" />
                Live Map Telemetry
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#287C78] border border-[#287C78]/25">
                  <p className="text-xl font-display font-extrabold text-[#287C78]">{complaints.length}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Filtered Pins</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                  <p className="text-xl font-display font-extrabold text-rose-500">{unresolvedCount}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Unresolved</p>
                </div>
                <div className="col-span-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-300">High / Critical Priority</span>
                  <span className="text-lg font-display font-bold text-amber-500">{highPriorityCount}</span>
                </div>
              </div>
              <Link to="/admin/complaints" className="smart-btn-primary w-full py-2 text-xs">
                Open Complaint Management
              </Link>
            </div>

            <div className="glass-card rounded-2xl p-4 max-h-[370px] overflow-y-auto space-y-2.5">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Ward Performance</h3>
              {wards.map((w) => (
                <div
                  key={w._id}
                  onClick={() => setWardFilter(w._id === wardFilter ? 'All' : w._id)}
                  className={`p-3 rounded-xl border cursor-pointer transition ${
                    wardFilter === w._id
                      ? 'bg-[#287C78] border-[#287C78]'
                      : 'bg-white/50 dark:bg-[#07162d]/70 border-slate-200 dark:border-[#287C78]/25 hover:border-[#287C78]/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-900 dark:text-white">{w.name}</span>
                    <span className="text-[#287C78]">{w.stats?.resolutionRate || 0}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#17324D] dark:bg-[#287C78]"
                      style={{ width: `${w.stats?.resolutionRate || 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    <span>Total: {w.stats?.total || 0}</span>
                    <span>Resolved: {w.stats?.resolved || 0}</span>
                    <span>Pending: {w.stats?.pending || 0}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
