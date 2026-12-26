import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Clock,
  Crosshair,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
} from 'lucide-react';
import { RECYCLABLE_MATERIALS } from '../lib/constants';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
const ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface LatLngLiteral {
  lat: number;
  lng: number;
}

interface PlaceLocationLike {
  lat: number | (() => number);
  lng: number | (() => number);
}

interface PlaceLike {
  id: string;
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: PlaceLocationLike | null;
  businessStatus?: string | null;
  googleMapsURI?: string | null;
  nationalPhoneNumber?: string | null;
  websiteURI?: string | null;
  regularOpeningHours?: { weekdayDescriptions?: string[] } | null;
  rating?: number | null;
  userRatingCount?: number | null;
  fetchFields: (opts: { fields: string[] }) => Promise<unknown>;
}

const DEFAULT_CENTER: LatLngLiteral = { lat: 20.5937, lng: 78.9629 };
const DEFAULT_ZOOM = 5;

const MATERIAL_SEARCH_TERMS: Record<string, string> = {
  All: 'recycling centre',
  'PET Plastic': 'plastic recycling centre',
  'HDPE Plastic': 'plastic recycling centre',
  Cardboard: 'cardboard paper recycling centre',
  'Paper & Newsprint': 'paper recycling centre',
  'Glass Bottles': 'glass recycling centre',
  'Aluminum Cans': 'metal can recycling centre',
  'Scrap Metal': 'scrap metal recycling centre',
  'E-Waste': 'e-waste recycling centre',
  Batteries: 'battery recycling drop off',
  Textiles: 'textile clothing recycling centre',
};

interface LiveCentreResult {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: LatLngLiteral;
  businessStatus?: string;
  googleMapsURI?: string;
  placeInstance: PlaceLike;
}

interface LiveCentreDetails {
  nationalPhoneNumber?: string;
  websiteURI?: string;
  weekdayDescriptions?: string[];
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
}

function isQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err);
  const upper = msg.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('QUOTA') ||
    upper.includes('429')
  );
}

function formatBusinessStatus(status?: string): { label: string; className: string } | null {
  if (!status) return null;
  if (status === 'OPERATIONAL') {
    return { label: 'Operational', className: 'text-[#065F46]' };
  }
  if (status === 'CLOSED_TEMPORARILY') {
    return { label: 'Temporarily closed', className: 'text-[#92400E]' };
  }
  if (status === 'CLOSED_PERMANENTLY') {
    return { label: 'Permanently closed', className: 'text-[#991B1B]' };
  }
  return null;
}

function getDirectionsUrl(centre: LiveCentreResult): string {
  if (centre.googleMapsURI) return centre.googleMapsURI;
  const params = new URLSearchParams({
    api: '1',
    destination: `${centre.location.lat},${centre.location.lng}`,
    destination_place_id: centre.id,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

interface CentreMarkerItemProps {
  centre: LiveCentreResult;
  isSelected: boolean;
  onSelect: (centre: LiveCentreResult) => void;
  onCloseInfo: () => void;
  details?: LiveCentreDetails;
}

function CentreMarkerItem({
  centre,
  isSelected,
  onSelect,
  onCloseInfo,
  details,
}: CentreMarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const { isDark } = useTheme();
  const statusInfo = formatBusinessStatus(centre.businessStatus);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={centre.location}
        title={centre.displayName}
        zIndex={isSelected ? 20 : 1}
        onClick={() => onSelect(centre)}
      >
        <Pin
          background={isSelected ? (isDark ? '#38B879' : '#047857') : isDark ? '#1F6E47' : '#14532D'}
          borderColor={isSelected ? (isDark ? '#4CD493' : '#064E3B') : isDark ? '#38B879' : '#052E16'}
          glyphColor={isDark && isSelected ? '#0D1913' : '#FFFFFF'}
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={onCloseInfo}
          headerContent={
            <div className="pr-2 font-semibold text-sm text-[#132219] leading-snug">
              {centre.displayName}
            </div>
          }
        >
          <div className="space-y-1.5 text-xs text-[#4A5D52] pt-0.5">
            <p className="leading-relaxed">{centre.formattedAddress}</p>
            {statusInfo && (
              <p className={`font-semibold ${statusInfo.className}`}>{statusInfo.label}</p>
            )}
            {details?.rating !== undefined && (
              <p className="text-[#132219] font-medium tabular-nums">
                Rating: {details.rating.toFixed(1)}
                {details.userRatingCount ? ` (${details.userRatingCount})` : ''}
              </p>
            )}
            <a
              href={getDirectionsUrl(centre)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline pt-1"
            >
              View on Google Maps
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface RecyclingMapContentProps {
  materialFilter: string;
  onMaterialFilterChange: (material: string) => void;
}

function RecyclingMapContent({
  materialFilter,
  onMaterialFilterChange,
}: RecyclingMapContentProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const coreLib = useMapsLibrary('core');
  const { theme, isDark } = useTheme();

  const [areaQuery, setAreaQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<LiveCentreResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsLoadingId, setDetailsLoadingId] = useState<string | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<string, LiveCentreDetails>>({});
  const [userCoords, setUserCoords] = useState<LatLngLiteral | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [lastSearchSummary, setLastSearchSummary] = useState<string>('');

  const activeRequestIdRef = useRef(0);
  const detailsInFlightRef = useRef<Record<string, boolean>>({});

  const selectedCentre = useMemo(
    () => results.find((r) => r.id === selectedId) ?? null,
    [results, selectedId],
  );

  const selectedDetails = selectedId ? detailsCache[selectedId] : undefined;

  const fitMapToPlaces = useCallback(
    (places: LiveCentreResult[], fallbackCenter?: LatLngLiteral) => {
      if (!map) return;
      if (places.length === 1) {
        map.panTo(places[0].location);
        map.setZoom(14);
        return;
      }
      if (places.length > 1 && coreLib?.LatLngBounds) {
        const bounds = new coreLib.LatLngBounds();
        places.forEach((p) => bounds.extend(p.location));
        if (fallbackCenter) bounds.extend(fallbackCenter);
        map.fitBounds(bounds, 56);
      } else if (fallbackCenter) {
        map.panTo(fallbackCenter);
        map.setZoom(12);
      }
    },
    [map, coreLib],
  );

  const runLiveSearch = useCallback(
    async (opts: { area?: string; center?: LatLngLiteral; material?: string }) => {
      if (!placesLib?.Place) {
        setMapError('Google Maps Places library is still loading. Please try again in a moment.');
        return;
      }

      const area = (opts.area ?? areaQuery).trim();
      const center = opts.center ?? null;
      const mat = opts.material ?? materialFilter;
      const baseTerm = MATERIAL_SEARCH_TERMS[mat] || `${mat} recycling centre`;

      if (!area && !center) {
        setMapError('Enter a city, neighborhood, or postcode — or click Use my location.');
        return;
      }

      const textQuery = area ? `${baseTerm} in ${area}` : baseTerm;
      const reqId = ++activeRequestIdRef.current;

      setSearching(true);
      setMapError(null);
      setHasSearched(true);
      setSelectedId(null);

      try {
        const request: Record<string, unknown> = {
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'businessStatus',
            'googleMapsURI',
          ],
          maxResultCount: 12,
          internalUsageAttributionIds: [ATTRIBUTION_ID],
        };

        if (center && !area) {
          request.locationBias = { center, radius: 15000 };
        }

        const searchResult = (await placesLib.Place.searchByText(
          request as unknown as Parameters<typeof placesLib.Place.searchByText>[0],
        )) as { places?: PlaceLike[] };
        if (reqId !== activeRequestIdRef.current) return;

        const rawPlaces = searchResult?.places ?? [];
        const mapped: LiveCentreResult[] = rawPlaces
          .filter((p): p is PlaceLike & { location: PlaceLocationLike } =>
            Boolean(p.id && p.location),
          )
          .map((p) => {
            const loc = p.location;
            const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
            const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
            return {
              id: p.id,
              displayName: p.displayName || 'Unnamed Recycling Facility',
              formattedAddress: p.formattedAddress || 'Address available on Google Maps',
              location: { lat, lng },
              businessStatus: p.businessStatus ?? undefined,
              googleMapsURI: p.googleMapsURI ?? undefined,
              placeInstance: p,
            };
          });

        setResults(mapped);
        setLastSearchSummary(
          area ? `"${baseTerm}" near ${area}` : `"${baseTerm}" near your current location`,
        );

        if (mapped.length > 0) {
          fitMapToPlaces(mapped, center ?? undefined);
        } else if (center && map) {
          map.panTo(center);
          map.setZoom(12);
        }
      } catch (err) {
        if (reqId !== activeRequestIdRef.current) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setMapError(
            'Google Maps search quota reached. Please try again later or check your API quota.',
          );
        } else {
          setMapError(
            'Could not load live facilities from Google Maps. Please check your connection and try again.',
          );
        }
        setResults([]);
      } finally {
        if (reqId === activeRequestIdRef.current) {
          setSearching(false);
        }
      }
    },
    [placesLib, areaQuery, materialFilter, fitMapToPlaces, map],
  );

  const handleSelectCentre = useCallback(
    async (centre: LiveCentreResult) => {
      setSelectedId(centre.id);
      if (map) {
        map.panTo(centre.location);
      }

      if (detailsCache[centre.id] || detailsInFlightRef.current[centre.id]) {
        return;
      }

      detailsInFlightRef.current[centre.id] = true;
      setDetailsLoadingId(centre.id);

      try {
        await centre.placeInstance.fetchFields({
          fields: [
            'nationalPhoneNumber',
            'websiteURI',
            'regularOpeningHours',
            'rating',
            'userRatingCount',
          ],
        });

        const place = centre.placeInstance;
        const details: LiveCentreDetails = {
          nationalPhoneNumber: place.nationalPhoneNumber ?? undefined,
          websiteURI: place.websiteURI ?? undefined,
          weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions ?? undefined,
          rating: place.rating ?? undefined,
          userRatingCount: place.userRatingCount ?? undefined,
        };

        setDetailsCache((prev) => ({ ...prev, [centre.id]: details }));
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        // Leave base fields visible without breaking selection
      } finally {
        detailsInFlightRef.current[centre.id] = false;
        setDetailsLoadingId((curr) => (curr === centre.id ? null : curr));
      }
    },
    [map, detailsCache],
  );

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setMapError('Location access is not supported by this browser. Enter a city or area instead.');
      return;
    }

    setLocating(true);
    setMapError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: LatLngLiteral = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(coords);
        setAreaQuery('');
        setLocating(false);
        void runLiveSearch({ area: '', center: coords, material: materialFilter });
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setMapError(
            'Location permission was denied. Type your city, neighborhood, or postcode to search.',
          );
        } else {
          setMapError('Unable to determine your current location. Enter a city or area instead.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLiveSearch({
      area: areaQuery,
      center: userCoords ?? undefined,
      material: materialFilter,
    });
  };

  // Clear error cleanly once Maps places library resolves
  useEffect(() => {
    if (placesLib && mapError?.includes('still loading')) {
      setMapError(null);
    }
  }, [placesLib, mapError]);

  return (
    <section className="space-y-4">
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#132219]">Live Map Search</h2>
            <p className="text-xs text-[#4A5D52]">
              Search real-world recycling drop-off points via Google Maps. Always verify accepted materials before visiting.
            </p>
          </div>
          {lastSearchSummary && (
            <p className="text-xs text-[#065F46] font-medium">
              Showing: {lastSearchSummary} ({results.length} found)
            </p>
          )}
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5"
        >
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#7B8E82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={areaQuery}
              onChange={(e) => setAreaQuery(e.target.value)}
              placeholder="City, neighborhood, or postcode (e.g. Chennai, Bengaluru)"
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-[#132219] focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter live map by material"
              value={materialFilter}
              onChange={(e) => onMaterialFilterChange(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-[#132219] focus:outline-none focus:border-[#14532D]"
            >
              <option value="All">All materials</option>
              {RECYCLABLE_MATERIALS.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={searching || locating}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search Map
            </button>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={searching || locating}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
              title="Search recycling centres near your current location"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
              Near Me
            </button>
          </div>
        </form>

        {mapError && (
          <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] rounded-lg px-3.5 py-2.5 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{mapError}</span>
          </div>
        )}
      </div>

      {/* Interactive Split Map + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
          <div className="h-[440px] w-full relative">
            <GoogleMap
              key={theme}
              mapId="DEMO_MAP_ID"
              colorScheme={isDark ? ColorScheme.DARK : ColorScheme.LIGHT}
              defaultCenter={DEFAULT_CENTER}
              defaultZoom={DEFAULT_ZOOM}
              gestureHandling="cooperative"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={[ATTRIBUTION_ID]}
              className="w-full h-full"
            >
              {userCoords && (
                <AdvancedMarker position={userCoords} title="Your approximate location">
                  <div className="w-4 h-4 rounded-full bg-[#2563EB] border-2 border-white shadow-md" />
                </AdvancedMarker>
              )}

              {results.map((centre) => (
                <CentreMarkerItem
                  key={centre.id}
                  centre={centre}
                  isSelected={selectedId === centre.id}
                  onSelect={(c) => void handleSelectCentre(c)}
                  onCloseInfo={() => setSelectedId(null)}
                  details={detailsCache[centre.id]}
                />
              ))}
            </GoogleMap>
          </div>
        </div>

        {/* Live Search Results & Selected Facility Detail */}
        <div className="lg:col-span-5 bg-white border border-[#DCE4DE] rounded-xl flex flex-col h-[440px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#DCE4DE] flex items-center justify-between gap-2 shrink-0">
            <h3 className="text-sm font-bold text-[#132219]">
              {selectedCentre ? 'Facility Details' : 'Google Maps Results'}
            </h3>
            {selectedCentre ? (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
              >
                Back to list
              </button>
            ) : (
              <span className="text-xs text-[#4A5D52] tabular-nums">
                {results.length} {results.length === 1 ? 'place' : 'places'}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {searching ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-sm text-[#4A5D52]">
                <Loader2 className="w-5 h-5 animate-spin text-[#14532D]" />
                <span>Searching live recycling facilities...</span>
              </div>
            ) : selectedCentre ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#065F46] mb-1">
                    Verified via Google Maps
                  </p>
                  <h4 className="text-lg font-bold text-[#132219] leading-snug">
                    {selectedCentre.displayName}
                  </h4>
                  {(() => {
                    const statusInfo = formatBusinessStatus(selectedCentre.businessStatus);
                    return statusInfo ? (
                      <p className={`text-xs font-semibold mt-1 ${statusInfo.className}`}>
                        {statusInfo.label}
                      </p>
                    ) : null;
                  })()}
                </div>

                <div className="space-y-2.5 text-sm text-[#4A5D52]">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#14532D]" />
                    <span>{selectedCentre.formattedAddress}</span>
                  </p>

                  {detailsLoadingId === selectedCentre.id && (
                    <p className="flex items-center gap-2 text-xs text-[#4A5D52]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Loading phone, website, and opening hours...
                    </p>
                  )}

                  {selectedDetails?.rating !== undefined && (
                    <p className="flex items-center gap-2 text-[#132219] tabular-nums">
                      <Star className="w-4 h-4 shrink-0 text-[#B45309]" />
                      <span className="font-semibold">{selectedDetails.rating.toFixed(1)}</span>
                      {selectedDetails.userRatingCount !== undefined && (
                        <span className="text-xs text-[#4A5D52]">
                          ({selectedDetails.userRatingCount} reviews)
                        </span>
                      )}
                    </p>
                  )}

                  {selectedDetails?.nationalPhoneNumber && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 shrink-0 text-[#14532D]" />
                      <a
                        href={`tel:${selectedDetails.nationalPhoneNumber}`}
                        className="text-[#14532D] hover:underline font-medium"
                      >
                        {selectedDetails.nationalPhoneNumber}
                      </a>
                    </p>
                  )}

                  {selectedDetails?.websiteURI && (
                    <p className="flex items-center gap-2 min-w-0">
                      <Globe className="w-4 h-4 shrink-0 text-[#14532D]" />
                      <a
                        href={selectedDetails.websiteURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#14532D] hover:underline font-medium truncate"
                      >
                        Visit website
                      </a>
                    </p>
                  )}

                  {selectedDetails?.weekdayDescriptions &&
                    selectedDetails.weekdayDescriptions.length > 0 && (
                      <div className="pt-2 border-t border-[#DCE4DE]">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#132219] mb-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#14532D]" />
                          Opening Hours
                        </p>
                        <ul className="space-y-1 text-xs text-[#4A5D52]">
                          {selectedDetails.weekdayDescriptions.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>

                <div className="pt-3 border-t border-[#DCE4DE] space-y-2">
                  <a
                    href={getDirectionsUrl(selectedCentre)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg"
                  >
                    <Navigation className="w-4 h-4" />
                    Get Directions on Google Maps
                  </a>
                  <p className="text-[11px] text-[#4A5D52] leading-relaxed">
                    Doorstep pickup requests are available through partnered facilities in the Community Directory below. Call ahead to confirm material acceptance.
                  </p>
                </div>
              </div>
            ) : results.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-2">
                <MapPin className="w-7 h-7 text-[#7B8E82]" />
                <p className="text-sm font-semibold text-[#132219]">
                  {hasSearched
                    ? 'No recycling centres found for this search'
                    : 'Search for verified centres on the map'}
                </p>
                <p className="text-xs text-[#4A5D52] max-w-xs leading-relaxed">
                  {hasSearched
                    ? 'Try switching the material filter to All materials or searching a broader city name.'
                    : 'Enter your city or postcode above, or click Near Me to locate real recycling centres via Google Maps.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {results.map((centre) => {
                  const statusInfo = formatBusinessStatus(centre.businessStatus);
                  return (
                    <button
                      key={centre.id}
                      type="button"
                      onClick={() => void handleSelectCentre(centre)}
                      className="w-full text-left p-3.5 rounded-lg border border-[#DCE4DE] hover:border-[#14532D] hover:bg-[#F6F8F6] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#132219] leading-snug">
                          {centre.displayName}
                        </p>
                        {statusInfo && (
                          <span className={`text-[11px] font-semibold shrink-0 ${statusInfo.className}`}>
                            {statusInfo.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4A5D52] leading-relaxed">
                        {centre.formattedAddress}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

interface RecyclingMapPanelProps {
  materialFilter: string;
  onMaterialFilterChange: (material: string) => void;
}

export function RecyclingMapPanel({
  materialFilter,
  onMaterialFilterChange,
}: RecyclingMapPanelProps) {
  const { profile } = useAuth();

  if (!MAPS_API_KEY) {
    return (
      <section className="bg-white border border-[#DCE4DE] rounded-xl p-6 text-center space-y-2">
        <MapPin className="w-6 h-6 text-[#7B8E82] mx-auto" />
        <p className="text-sm font-semibold text-[#132219]">
          Interactive map unavailable
        </p>
        <p className="text-xs text-[#4A5D52] max-w-md mx-auto">
          The Google Maps API key is not configured for this environment. You can still browse and filter the Community Directory below.
        </p>
      </section>
    );
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['places', 'marker', 'core']}
      language={profile?.language || 'en'}
    >
      <RecyclingMapContent
        materialFilter={materialFilter}
        onMaterialFilterChange={onMaterialFilterChange}
      />
    </APIProvider>
  );
}
