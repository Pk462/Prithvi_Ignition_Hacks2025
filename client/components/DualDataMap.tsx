import { useEffect, useRef, useState, useMemo } from "react";
import L from "leaflet";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { useNCEIData } from "../hooks/useNCEIData";
import {
  getPointColor,
  getPointIcon,
  formatReportType,
} from "../types/dataTypes";
import { ResearchDataPoint, CommunityReportPoint } from "../types/dataTypes";
import { ChevronDown, ChevronUp } from "lucide-react";

interface DualDataMapProps {
  onAddData?: () => void;
  communityData?: any[];
  researchData?: any[];
  isModalOpen?: boolean;
}

export default function DualDataMap({
  onAddData,
  communityData: propsCommunityData,
  researchData: propsResearchData,
  isModalOpen = false,
}: DualDataMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const researchLayerRef = useRef<L.LayerGroup | null>(null);
  const communityLayerRef = useRef<L.LayerGroup | null>(null);
  const heatmapRef = useRef<L.LayerGroup | null>(null);

  const [overlays, setOverlays] = useState({
    researchData: true,
    communityReports: true,
    heatmap: false,
  });

  const [isDataLayersCollapsed, setIsDataLayersCollapsed] = useState(false);
  const [isLegendCollapsed, setIsLegendCollapsed] = useState(false);
  const [isDataLimitCollapsed, setIsDataLimitCollapsed] = useState(false);
  const [dataLimit, setDataLimit] = useState(10); // Start very small for instant load
  const [isChangingLimit, setIsChangingLimit] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  // Use single hook instance with dynamic data limit
  const {
    researchData: hookResearchData,
    researchTotalCount,
    highPollutionCount,
    communityData: hookCommunityData,
    communityTotalCount,
    activeReports,
    criticalReports,
    loading: finalLoading,
    error: finalError,
    isOptimized: finalIsOptimized,
  } = useNCEIData(dataLimit);

  // Use props data when available for consistency, fallback to hook data
  // For research data, always use hook data to respect dataLimit changes
  const finalResearchData = hookResearchData; // Always use hook data to respect limit
  const finalCommunityData = propsCommunityData || hookCommunityData;

  // Debounced data limit change to prevent rapid map recreation
  const handleDataLimitChange = (newLimit: number) => {
    if (isChangingLimit) return; // Prevent rapid changes

    setIsChangingLimit(true);
    setDataLimit(newLimit);

    // Reset flag after a longer delay to prevent rapid changes
    setTimeout(() => {
      setIsChangingLimit(false);
    }, 1000);
  };

  // Force map update when community data changes
  useEffect(() => {
    if (mapInstanceRef.current && finalCommunityData.length > 0) {
      // Force a small state change to trigger map recreation
      setOverlays((prev) => ({ ...prev }));
    }
  }, [finalCommunityData.length]);

  const toggleOverlay = (overlay: keyof typeof overlays) => {
    setOverlays((prev) => {
      const newOverlays = { ...prev, [overlay]: !prev[overlay] };

      // Update map layers based on overlay state
      if (mapInstanceRef.current) {
        const map = mapInstanceRef.current;

        if (overlay === "researchData" && researchLayerRef.current) {
          if (newOverlays.researchData) {
            map.addLayer(researchLayerRef.current);
          } else {
            map.removeLayer(researchLayerRef.current);
          }
        }

        if (overlay === "communityReports" && communityLayerRef.current) {
          if (newOverlays.communityReports) {
            map.addLayer(communityLayerRef.current);
          } else {
            map.removeLayer(communityLayerRef.current);
          }
        }

        if (
          overlay === "heatmap" &&
          heatmapRef.current &&
          researchLayerRef.current
        ) {
          if (newOverlays.heatmap) {
            map.addLayer(heatmapRef.current);
            if (newOverlays.researchData) {
              map.removeLayer(researchLayerRef.current);
            }
          } else {
            map.removeLayer(heatmapRef.current);
            if (newOverlays.researchData) {
              map.addLayer(researchLayerRef.current);
            }
          }
        }
      }

      return newOverlays;
    });
  };

  useEffect(() => {
    if (
      !mapRef.current ||
      finalLoading ||
      (finalResearchData.length === 0 && finalCommunityData.length === 0)
    ) {
      // Don't create map until we have data
      return;
    }

    // Recreate map when data limit changes or it doesn't exist
    if (mapInstanceRef.current) {
      try {
        // Stop any ongoing animations/transitions first
        mapInstanceRef.current.stop();

        // Clear all layers first to prevent context issues
        if (researchLayerRef.current) {
          researchLayerRef.current.clearLayers();
          researchLayerRef.current = null;
        }
        if (communityLayerRef.current) {
          communityLayerRef.current.clearLayers();
          communityLayerRef.current = null;
        }
        if (heatmapRef.current) {
          heatmapRef.current.clearLayers();
          heatmapRef.current = null;
        }

        // Remove existing map with better cleanup
        mapInstanceRef.current.off(); // Remove all event listeners
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      } catch (error) {
        console.warn("Error cleaning up map:", error);
        // Force reset even if cleanup fails
        mapInstanceRef.current = null;
        researchLayerRef.current = null;
        communityLayerRef.current = null;
        heatmapRef.current = null;
      }
    }

    // Initialize map with controlled scroll behavior
    const map = L.map(mapRef.current, {
      scrollWheelZoom: "center", // Only zoom at center, prevents page scroll
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: false, // Disable keyboard to prevent conflicts
      zoomControl: true,
      renderer: L.svg(), // Use SVG renderer to avoid canvas issues
    }).setView([40.0, -100.0], 3);

    // Store the map instance
    mapInstanceRef.current = map;

    // Ensure map is properly initialized
    setTimeout(() => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch (error) {
          console.warn("Error invalidating map size:", error);
        }
      }
    }, 50);

    // Create layer groups (always recreate them)
    researchLayerRef.current = L.layerGroup();
    communityLayerRef.current = L.layerGroup();
    heatmapRef.current = L.layerGroup();

    // Add mouse tracking for coordinates
    map.on("mousemove", (e: L.LeafletMouseEvent) => {
      setCursorCoords({
        lat: parseFloat(e.latlng.lat.toFixed(6)),
        lng: parseFloat(e.latlng.lng.toFixed(6)),
      });
    });

    // Clear coordinates when mouse leaves map
    map.on("mouseout", () => {
      setCursorCoords(null);
    });

    // Add OpenStreetMap tiles - 100% FREE!
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Add research data markers (NCEI scientific data)
    console.log(
      `Adding research data points: ${finalResearchData.length} (limit: ${dataLimit})`,
    );
    finalResearchData.forEach((point, index) => {
      const researchPoint = { ...point, type: "research" } as ResearchDataPoint;

      // Create circle marker for research data
      const circle = L.circle([point.lat, point.lng], {
        color: getPointColor(researchPoint),
        fillColor: getPointColor(researchPoint),
        fillOpacity: 0.4,
        radius: 30000,
        weight: 2,
      });

      // Research marker icon
      const marker = L.marker([point.lat, point.lng], {
        icon: L.divIcon({
          className: "research-marker",
          html: `<div style="
            background: ${getPointColor(researchPoint)};
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 8px;
          ">🔬</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        }),
      });

      const researchPopupContent = `
        <div class="p-3 min-w-[300px]">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-lg">🔬</span>
            <h3 class="font-semibold text-blue-700">Research Data</h3>
          </div>
          <div class="bg-blue-50 p-2 rounded mb-3">
            <h4 class="font-medium">${point.location}</h4>
          </div>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span>Concentration:</span>
              <span class="font-mono">${point.concentration.toFixed(3)} ${point.unit}</span>
            </div>
            <div class="flex justify-between">
              <span>Classification:</span>
              <span>${point.concentrationClass}</span>
            </div>
            <div class="flex justify-between">
              <span>Method:</span>
              <span>${point.samplingMethod}</span>
            </div>
            <div class="flex justify-between">
              <span>Organization:</span>
              <span>${point.organization}</span>
            </div>
            <div class="flex justify-between">
              <span>Date:</span>
              <span>${point.date}</span>
            </div>
            <div class="mt-2 pt-2 border-t">
              <span class="text-xs text-gray-600">📊 Scientific measurement from NCEI database</span>
            </div>
          </div>
        </div>
      `;

      circle.bindPopup(researchPopupContent);
      marker.bindPopup(researchPopupContent);

      researchLayerRef.current!.addLayer(circle);
      researchLayerRef.current!.addLayer(marker);
    });

    // Add community report markers
    console.log("Adding community reports:", finalCommunityData.length);
    finalCommunityData.forEach((report, index) => {
      const reportIcon = getPointIcon(report);
      const reportColor = getPointColor(report);

      // Create marker for community report
      const marker = L.marker([report.lat, report.lng], {
        icon: L.divIcon({
          className: "community-marker",
          html: `<div style="
            background: ${reportColor};
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 3px 6px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
          ">${reportIcon}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
      });

      const communityPopupContent = `
        <div class="p-3 min-w-[320px]">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-lg">${reportIcon}</span>
            <h3 class="font-semibold text-orange-700">Community Report</h3>
            <span class="ml-auto px-2 py-1 text-xs rounded ${
              report.severity === "critical"
                ? "bg-red-100 text-red-700"
                : report.severity === "high"
                  ? "bg-orange-100 text-orange-700"
                  : report.severity === "medium"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-blue-100 text-blue-700"
            }">${report.severity.toUpperCase()}</span>
          </div>
          <div class="bg-orange-50 p-2 rounded mb-3">
            <h4 class="font-medium">${report.location}</h4>
            <p class="text-sm text-orange-800">${formatReportType(report.reportType)}</p>
          </div>
          <div class="space-y-2 text-sm">
            <div>
              <span class="font-medium">Description:</span>
              <p class="mt-1 text-gray-700">${report.description}</p>
            </div>
            <div class="flex justify-between">
              <span>Reported by:</span>
              <span>${report.reportedBy}</span>
            </div>
            <div class="flex justify-between">
              <span>Date:</span>
              <span>${report.date}</span>
            </div>
            <div class="flex justify-between">
              <span>Status:</span>
              <span class="px-2 py-1 text-xs rounded ${
                report.status === "active"
                  ? "bg-red-100 text-red-700"
                  : report.status === "investigating"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-green-100 text-green-700"
              }">${report.status.toUpperCase()}</span>
            </div>
            <div class="flex justify-between">
              <span>Verified:</span>
              <span>${report.verified ? "✅ Yes" : "⏳ Pending"}</span>
            </div>
            <div class="mt-2 pt-2 border-t">
              <span class="text-xs text-gray-600">📋 Community-submitted incident report</span>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(communityPopupContent);
      communityLayerRef.current!.addLayer(marker);
    });

    // Add heatmap circles for research data
    finalResearchData.forEach((point) => {
      const researchPoint = { ...point, type: "research" } as ResearchDataPoint;
      const baseRadius = 80000;
      const radius = baseRadius + point.concentration * 60000;
      const heatCircle = L.circle([point.lat, point.lng], {
        color: "transparent",
        fillColor: getPointColor(researchPoint),
        fillOpacity: 0.2 + point.concentration * 0.3,
        radius: radius,
        weight: 0,
      });
      heatmapRef.current!.addLayer(heatCircle);
    });

    // Add initial layers based on overlay state
    if (overlays.researchData && researchLayerRef.current) {
      researchLayerRef.current.addTo(map);
    }
    if (overlays.communityReports && communityLayerRef.current) {
      communityLayerRef.current.addTo(map);
    }

    // Auto-fit map to show all markers
    try {
      const allPoints: [number, number][] = [];
      finalResearchData.forEach((point) =>
        allPoints.push([point.lat, point.lng]),
      );
      finalCommunityData.forEach((report) =>
        allPoints.push([report.lat, report.lng]),
      );

      if (allPoints.length > 0) {
        const bounds = L.latLngBounds(allPoints);
        // Add delay to ensure map is fully initialized before fitting bounds
        setTimeout(() => {
          if (mapInstanceRef.current) {
            try {
              mapInstanceRef.current.fitBounds(bounds, {
                padding: [20, 20],
                animate: false, // Disable animation to prevent timing issues
              });
            } catch (boundsError) {
              console.warn("Error fitting bounds:", boundsError);
            }
          }
        }, 100);
      }
    } catch (error) {
      console.warn("Error calculating bounds:", error);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [
    finalResearchData.length,
    finalCommunityData, // Use full array reference to detect any changes
    finalLoading,
    dataLimit,
    overlays.communityReports,
  ]);

  if (finalLoading) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading environmental data...</p>
          <p className="text-xs text-gray-500 mt-2">
            🔬 NCEI research data + 📋 Community reports
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Optimized for performance
          </p>
        </div>
      </div>
    );
  }

  if (finalError) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-red-50 rounded-lg">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error loading data:</p>
          <p className="text-red-500">{finalError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        ref={mapRef}
        className="w-full h-full rounded-lg"
        style={{
          touchAction: "manipulation",
          overscrollBehavior: "none",
          scrollBehavior: "auto",
          WebkitOverflowScrolling: "auto",
          position: "relative",
          overflow: "hidden",
          isolation: "isolate",
        }}
      />

      {/* Map Controls - Hidden when modal is open */}
      {!isModalOpen && (
        <div className="absolute top-4 right-4 z-[1000] space-y-2 max-w-[250px]">
          {/* Data Layers Panel */}
          <div className="bg-card/95 backdrop-blur-sm border rounded-lg shadow-lg">
            <button
              onClick={() => setIsDataLayersCollapsed(!isDataLayersCollapsed)}
              className="w-full flex items-center justify-between p-3 text-sm font-semibold hover:bg-muted/50 rounded-t-lg"
            >
              Data Layers
              {isDataLayersCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
            {!isDataLayersCollapsed && (
              <div className="p-3 pt-0 space-y-2">
                <Button
                  variant={overlays.researchData ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleOverlay("researchData")}
                  className="w-full justify-start"
                >
                  🔬 Research Data
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {finalResearchData.length}
                  </Badge>
                </Button>
                <Button
                  variant={overlays.communityReports ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleOverlay("communityReports")}
                  className="w-full justify-start"
                >
                  📋 Community Reports
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {finalCommunityData.length}
                  </Badge>
                </Button>
                <Button
                  variant={overlays.heatmap ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleOverlay("heatmap")}
                  className="w-full justify-start"
                >
                  🔥 Heatmap (Research)
                </Button>
              </div>
            )}
          </div>

          {/* Legend Panel */}
          <div className="bg-card/95 backdrop-blur-sm border rounded-lg shadow-lg">
            <button
              onClick={() => setIsLegendCollapsed(!isLegendCollapsed)}
              className="w-full flex items-center justify-between p-3 text-sm font-semibold hover:bg-muted/50 rounded-t-lg"
            >
              Legend
              {isLegendCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
            {!isLegendCollapsed && (
              <div className="p-3 pt-0 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span>🔬</span>
                  <span>Scientific Research</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>☢️</span>
                  <span>Pesticide Spill</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>🛢️</span>
                  <span>Oil Spill</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>🧪</span>
                  <span>Chemical Runoff</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>🚰</span>
                  <span>Sewage Discharge</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>🐟</span>
                  <span>Fish Kill</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>⚠️</span>
                  <span>Other Incidents</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Coordinate Display Bar - Bottom Center */}
      {cursorCoords && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1000]">
          <div className="bg-card/95 backdrop-blur-sm border rounded-lg shadow-lg px-4 py-2">
            <div className="flex items-center gap-4 text-sm font-mono">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Lat:</span>
                <span className="font-semibold text-blue-600">
                  {cursorCoords.lat}°
                </span>
              </div>
              <div className="w-px h-4 bg-border"></div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Lng:</span>
                <span className="font-semibold text-green-600">
                  {cursorCoords.lng}°
                </span>
              </div>
              <div className="w-px h-4 bg-border"></div>
              <span className="text-xs text-muted-foreground">
                📍 Cursor Position
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Data Limit Control Panel - Bottom Left - Hidden when modal is open */}
      {!isModalOpen && (
        <div className="absolute bottom-4 left-4 z-[1000] max-w-[200px]">
          <div className="bg-card/95 backdrop-blur-sm border rounded-lg shadow-lg">
            <button
              onClick={() => setIsDataLimitCollapsed(!isDataLimitCollapsed)}
              className="w-full flex items-center justify-between p-3 text-sm font-semibold hover:bg-muted/50 rounded-t-lg"
            >
              Data Limit
              {isDataLimitCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
            {!isDataLimitCollapsed && (
              <div className="p-3 pt-0 space-y-3">
                <div className="text-xs text-muted-foreground">
                  Showing {finalResearchData.length} of {researchTotalCount}{" "}
                  research points
                  {finalIsOptimized && (
                    <span className="block text-green-600 mt-1">
                      ⚡ Performance Optimized
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  <Button
                    variant={dataLimit === 10 ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleDataLimitChange(10)}
                    disabled={isChangingLimit}
                    className="w-full text-xs"
                  >
                    Fast (10 points)
                  </Button>
                  <Button
                    variant={dataLimit === 30 ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleDataLimitChange(30)}
                    disabled={isChangingLimit}
                    className="w-full text-xs"
                  >
                    Medium (30 points)
                  </Button>
                  <Button
                    variant={dataLimit === 100 ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleDataLimitChange(100)}
                    disabled={isChangingLimit}
                    className="w-full text-xs"
                  >
                    High (100 points)
                  </Button>
                  <Button
                    variant={dataLimit === 500 ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleDataLimitChange(500)}
                    disabled={isChangingLimit}
                    className="w-full text-xs"
                  >
                    Max (500 points)
                  </Button>
                </div>
                <div className="text-xs text-amber-600">
                  ⚠️ Higher limits may slow performance
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
