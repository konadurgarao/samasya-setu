import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Crosshair,
  ExternalLink,
  Filter,
  Layers,
  ListFilter,
  Loader2,
  MapPin,
  Navigation,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, STATUS_META } from '../../utils/constants';
import {
  createPinSelectorIcon,
  createStatusMarkerIcon,
  createUserLocationIcon,
  DEFAULT_CENTER,
  getTileConfig,
} from '../../components/map/LeafletSetup';

function FlyToLocation({ coords, zoom = 14 }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, zoom, { duration: 0.9 });
    }
  }, [coords, zoom, map]);
  return null;
}

function MapPinPlacer({ enabled, onPick }) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onPick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function CitizenMapPage() {
  const { isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapError, setMapError] = useState('');
  const [tileMode, setTileMode] = useState(isDark ? 'dark' : 'osm');

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [nearbyOnly, setNearbyOnly] = useState(false);

  // User Location & Pin Selection (NEVER invented)
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const [flyTarget, setFlyTarget] = useState(null);

  const [pinMode, setPinMode] = useState(false);
  const [pickedPin, setPickedPin] = useState(null); // { lat, lng, address, loading }
  const [drawerOpen, setDrawerOpen] = useState(true);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setMapError('');
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'All') params.append('category', categoryFilter);
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (searchTerm.trim()) params.append('search', searchTerm.trim());
      if (nearbyOnly && userCoords) {
        params.append('lat', userCoords[0]);
        params.append('lng', userCoords[1]);
        params.append('radiusKm', '5');
      }

      const { data } = await api.get(`/complaints/map?${params.toString()}`);
      setComplaints(data.complaints || []);
    } catch (err) {
      setMapError(err.response?.data?.message || 'Unable to load community complaint markers.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, searchTerm, nearbyOnly, userCoords]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const requestUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is not supported by your browser. Click the map to drop a pin manually.');
      return;
    }
    setLocating(true);
    setLocationNotice('Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        setUserCoords(coords);
        setFlyTarget(coords);
        setLocating(false);
        setLocationNotice('Current location acquired.');
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === 1
            ? 'Location permission denied. You can still browse or drop a pin manually on the map.'
            : 'Unable to determine your location right now. Manual map selection is active.';
        setLocationNotice(msg);
        toast.info(msg);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePinSelect = async (lat, lng) => {
    setPickedPin({ lat, lng, address: 'Resolving address...', loading: true });
    try {
      const { data } = await api.get(`/public/reverse-geocode?lat=${lat}&lng=${lng}`);
      setPickedPin({
        lat,
        lng,
        address: data.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        loading: false,
      });
    } catch {
      setPickedPin({
        lat,
        lng,
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        loading: false,
      });
    }
  };

  const handleReportAtPin = () => {
    if (!pickedPin) return;
    navigate('/report', {
      state: {
        prefillLocation: {
          lat: pickedPin.lat,
          lng: pickedPin.lng,
          address: pickedPin.address,
        },
      },
    });
  };

  const tile = getTileConfig(tileMode);

  const mapContent = (
    <div className="relative h-[calc(100vh-4.5rem)] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-[#287C78]/25">
      {/* Top Floating Filter & Search Bar */}
      <div className="absolute top-3 left-3 right-3 z-[400] flex flex-col gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto glass-panel rounded-2xl p-2 flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[#287C78] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ID, title or street..."
              className="smart-input pl-9 py-1.5 text-xs"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="smart-input w-auto py-1.5 text-xs"
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="smart-input w-auto py-1.5 text-xs"
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            onClick={requestUserLocation}
            disabled={locating}
            className="glass-panel px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-[#287C78] hover:border-[#287C78] inline-flex items-center gap-1.5 transition"
          >
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            My Location
          </button>

          {userCoords && (
            <button
              onClick={() => setNearbyOnly((n) => !n)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
                nearbyOnly
                  ? 'bg-[#287C78] text-white border-[#287C78] shadow-card'
                  : 'glass-panel text-slate-700 dark:text-slate-200'
              }`}
            >
              <Crosshair className="w-4 h-4" />
              Nearby (5 km)
            </button>
          )}

          <button
            onClick={() => setPinMode((p) => !p)}
            className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
              pinMode
                ? 'bg-[#17324D] dark:bg-[#287C78] text-white border-[#287C78] shadow-card'
                : 'glass-panel text-slate-700 dark:text-slate-200 hover:border-[#287C78]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            {pinMode ? 'Click Map to Pin...' : 'Select Pin'}
          </button>

          <button
            onClick={() => setTileMode((m) => (m === 'dark' ? 'osm' : 'dark'))}
            className="glass-panel p-2.5 rounded-2xl text-slate-600 dark:text-[#4EA8A3] hover:border-[#287C78] transition"
            title="Switch Map Style"
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={() => setDrawerOpen((d) => !d)}
            className="glass-panel px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <ListFilter className="w-4 h-4 text-[#287C78]" />
            Issues ({complaints.length})
          </button>
        </div>
        </div>

        {(locationNotice || mapError) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Location Notice Banner */}
            {locationNotice ? (
              <div className="pointer-events-auto glass-panel rounded-xl px-3 py-1.5 text-xs text-[#287C78] flex items-center gap-2 shadow-sm">
                <span>{locationNotice}</span>
                <button onClick={() => setLocationNotice('')} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : <div />}

            {/* Map Error Banner */}
            {mapError && (
              <div
                className={`pointer-events-auto bg-rose-600/95 text-white rounded-xl px-4 py-2 text-xs font-medium shadow-lg max-w-sm ${
                  drawerOpen ? 'md:mr-[21rem]' : ''
                }`}
              >
                {mapError}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Leaflet Map */}
      <MapContainer center={DEFAULT_CENTER} zoom={12} zoomControl={false} className="h-full w-full" scrollWheelZoom>
        <ZoomControl position="bottomleft" />
        <TileLayer key={tileMode} url={tile.url} attribution={tile.attribution} className={tile.className} />
        <FlyToLocation coords={flyTarget} />
        <MapPinPlacer enabled={pinMode} onPick={handlePinSelect} />

        {/* Current User Location Marker (only if permission granted) */}
        {userCoords && (
          <Marker position={userCoords} icon={createUserLocationIcon()}>
            <Popup>
              <div className="p-3 text-xs">
                <p className="font-bold text-[#287C78]">Your Current Location</p>
                <p className="text-slate-300 mt-1 font-mono">
                  {userCoords[0].toFixed(5)}, {userCoords[1].toFixed(5)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* User Selected Pin Marker */}
        {pickedPin && (
          <Marker position={[pickedPin.lat, pickedPin.lng]} icon={createPinSelectorIcon()}>
            <Popup>
              <div className="p-3.5 space-y-2 max-w-[260px]">
                <p className="text-xs font-bold text-[#287C78] uppercase tracking-wider">Selected Pin Location</p>
                <p className="text-xs text-slate-200 leading-snug">{pickedPin.address}</p>
                <p className="text-[11px] font-mono text-slate-400">
                  Lat: {pickedPin.lat.toFixed(5)} | Lng: {pickedPin.lng.toFixed(5)}
                </p>
                <button
                  onClick={handleReportAtPin}
                  className="w-full py-2 px-3 rounded-xl bg-[#17324D] dark:bg-[#287C78] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Report Issue Here
                </button>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Public Complaint Markers */}
        {complaints.map((c) => {
          const coords = c.location?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const pos = [coords[1], coords[0]];
          const meta = STATUS_META[c.status] || STATUS_META.Pending;

          return (
            <Marker
              key={c._id}
              position={pos}
              icon={createStatusMarkerIcon(c.status, c.priority === 'Critical')}
            >
              <Popup>
                <div className="p-3.5 space-y-2.5 max-w-[270px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#287C78]">{c.complaintId}</span>
                    <span
                      style={{ backgroundColor: `${meta.hex}25`, color: meta.hex, borderColor: `${meta.hex}55` }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    >
                      {c.status}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-sm text-white leading-snug">{c.title}</h4>
                  <div className="text-[11px] text-slate-300 space-y-1">
                    <p>
                      <span className="text-slate-400">Category:</span> {c.category}
                    </p>
                    <p>
                      <span className="text-slate-400">Location:</span>{' '}
                      {c.location?.address || c.ward?.name || 'Geo-tagged point'}
                    </p>
                    <p>
                      <span className="text-slate-400">Date:</span>{' '}
                      {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    to={`/complaints/${c._id}`}
                    className="w-full py-2 px-3 rounded-xl bg-[#287C78] hover:bg-[#287C78] border border-[#287C78]/25 text-cyan-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    View Details <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Status Color Legend */}
      <div className="absolute bottom-4 left-14 z-[400] glass-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center gap-3 text-[11px] max-w-[calc(100%-4.5rem)] md:max-w-[calc(100%-25rem)]">
        {COMPLAINT_STATUSES.map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_META[s].hex }} />
            {s}
          </span>
        ))}
      </div>

      {/* Selected Pin Floating Inspector */}
      <AnimatePresence>
        {pickedPin && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-16 left-4 z-[400] glass-panel rounded-2xl p-4 max-w-xs w-full shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#287C78]">Pinned Coordinates</span>
              <button onClick={() => setPickedPin(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5 leading-snug">{pickedPin.address}</p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              {pickedPin.lat.toFixed(5)}, {pickedPin.lng.toFixed(5)}
            </p>
            <button onClick={handleReportAtPin} className="smart-btn-primary w-full py-2 text-xs mt-3">
              <PlusCircle className="w-3.5 h-3.5" />
              Report Issue at This Pin
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nearby Reported Problems Side Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.aside
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            className="hidden md:flex flex-col absolute top-20 bottom-4 right-3 w-80 z-[400] glass-panel rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="p-3.5 border-b border-slate-200 dark:border-[#287C78]/25 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#287C78]" />
                <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Community Reports ({complaints.length})
                </span>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {loading ? (
                <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-[#287C78]" />
                  Loading map telemetry...
                </div>
              ) : complaints.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">No complaints match your current filters.</p>
              ) : (
                complaints.map((c) => {
                  const coords = c.location?.coordinates;
                  const meta = STATUS_META[c.status] || STATUS_META.Pending;
                  return (
                    <div
                      key={c._id}
                      onClick={() => coords && setFlyTarget([coords[1], coords[0]])}
                      className="p-3 rounded-xl bg-white/60 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 hover:border-[#287C78]/25 cursor-pointer transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#287C78]">{c.complaintId}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.hex }}
                          title={c.status}
                        />
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-1 line-clamp-1">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {c.category} • {c.ward?.name || c.location?.address || 'City Grid'}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                        <Link
                          to={`/complaints/${c._id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#287C78] font-semibold hover:underline"
                        >
                          Details →
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Interactive Civic Map" subtitle="Explore live community complaints & pin issue coordinates">
        {mapContent}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#13263A]">
      <PublicNavbar />
      <div className="p-2 sm:p-4 flex-1">{mapContent}</div>
    </div>
  );
}
