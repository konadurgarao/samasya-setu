import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, Loader2, MapPin, Navigation } from 'lucide-react';
import { createPinSelectorIcon, DEFAULT_CENTER, getTileConfig } from './LeafletSetup';
import api from '../../utils/api';
import { useTheme } from '../../context/ThemeContext';

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function RecenterHelper({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, Math.max(map.getZoom(), 15), { duration: 0.8 });
    }
  }, [position, map]);
  return null;
}

export default function LocationPickerMap({ lat, lng, onLocationSelect }) {
  const { isDark } = useTheme();
  const [tileMode, setTileMode] = useState(isDark ? 'dark' : 'osm');
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [geoStatus, setGeoStatus] = useState('');

  const hasSelected = lat != null && lng != null && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng));
  const selectedPos = hasSelected ? [Number(lat), Number(lng)] : null;

  const lookupAddress = async (targetLat, targetLng) => {
    setGeocoding(true);
    try {
      const { data } = await api.get(`/public/reverse-geocode?lat=${targetLat}&lng=${targetLng}`);
      onLocationSelect({
        lat: targetLat,
        lng: targetLng,
        address: data.address || `${targetLat.toFixed(5)}, ${targetLng.toFixed(5)}`,
      });
    } catch {
      onLocationSelect({
        lat: targetLat,
        lng: targetLng,
        address: `${targetLat.toFixed(5)}, ${targetLng.toFixed(5)}`,
      });
    } finally {
      setGeocoding(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable. Click directly on the map to pin the location.');
      return;
    }
    setLocating(true);
    setGeoStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setGeoStatus('Current GPS location locked. Click map anytime to adjust.');
        lookupAddress(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setLocating(false);
        setGeoStatus(
          err.code === 1
            ? 'Location permission denied. Please click directly on the map to place your complaint pin.'
            : 'Unable to acquire GPS fix. Please click on the map to select location manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const tile = getTileConfig(tileMode);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#287C78]/15 text-[#287C78] border border-[#287C78]/25 hover:bg-[#287C78]/25 transition"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
          Use My Current Location
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTileMode((m) => (m === 'dark' ? 'osm' : 'dark'))}
            className="px-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-[#287C78]/25 hover:border-[#287C78] transition"
          >
            {tileMode === 'dark' ? 'Standard Map' : 'Dark Smart Map'}
          </button>
          {geocoding && (
            <span className="inline-flex items-center gap-1 text-xs text-[#287C78]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resolving address...
            </span>
          )}
        </div>
      </div>

      {geoStatus && (
        <p className="text-xs text-slate-500 dark:text-[#4EA8A3] flex items-center gap-1.5">
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          {geoStatus}
        </p>
      )}

      <div className="h-[340px] w-full rounded-2xl overflow-hidden border border-slate-300 dark:border-[#287C78]/25 shadow-lg relative">
        <MapContainer
          center={selectedPos || DEFAULT_CENTER}
          zoom={selectedPos ? 15 : 12}
          className="h-full w-full"
          scrollWheelZoom
        >
          <TileLayer key={tileMode} url={tile.url} attribution={tile.attribution} className={tile.className} />
          <MapClickHandler onSelect={lookupAddress} />
          {selectedPos && (
            <>
              <RecenterHelper position={selectedPos} />
              <Marker
                position={selectedPos}
                icon={createPinSelectorIcon()}
                draggable
                eventHandlers={{
                  dragend: (e) => {
                    const m = e.target.getLatLng();
                    lookupAddress(m.lat, m.lng);
                  },
                }}
              />
            </>
          )}
        </MapContainer>

        {!selectedPos && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[400] px-4 py-2 rounded-full bg-slate-900/85 text-[#287C78] text-xs font-medium border border-[#287C78]/25 backdrop-blur-md pointer-events-none flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            Click anywhere on the map to drop your complaint pin
          </div>
        )}
      </div>

      {selectedPos && (
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#07162d] border border-slate-200 dark:border-[#287C78]/25">
            <span className="text-slate-400 block">Latitude</span>
            <span className="font-mono font-semibold text-[#287C78]">{selectedPos[0].toFixed(6)}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#07162d] border border-slate-200 dark:border-[#287C78]/25">
            <span className="text-slate-400 block">Longitude</span>
            <span className="font-mono font-semibold text-[#287C78]">{selectedPos[1].toFixed(6)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
