import { useState, useEffect, useMemo } from "react";
import { NCEIDataPoint, loadNCEIDataFromCSV } from "../utils/csvParser";
import { extendedNCEIData } from "../data/nceiData";
import { sampleCommunityReports } from "../data/communityReports";
import {
  optimizeDataForDisplay,
  OptimizedDataset,
} from "../utils/dataOptimization";
import { ResearchDataPoint, CommunityReportPoint } from "../types/dataTypes";

// Cache to avoid reloading data - cleared for performance optimization
let cachedData: NCEIDataPoint[] | null = null;
let loadingPromise: Promise<NCEIDataPoint[]> | null = null;

export function useNCEIData(maxDisplayPoints: number = 10) {
  const [researchData, setResearchData] = useState<NCEIDataPoint[]>([]);
  const [communityData, setCommunityData] = useState<CommunityReportPoint[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Optimize research data for display performance
  const optimizedResearchData = useMemo((): OptimizedDataset => {
    if (researchData.length === 0) {
      return {
        sample: [],
        totalCount: 0,
        highPollutionCount: 0,
        representativePoints: [],
      };
    }
    return optimizeDataForDisplay(researchData, maxDisplayPoints);
  }, [researchData, maxDisplayPoints]);

  // Community data (keep all for now since it's smaller)
  const optimizedCommunityData = useMemo(() => {
    return {
      sample: communityData,
      totalCount: communityData.length,
      activeReports: communityData.filter((r) => r.status === "active").length,
      criticalReports: communityData.filter((r) => r.severity === "critical")
        .length,
    };
  }, [communityData]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Clear cache to force reload with new optimization
        cachedData = null;
        loadingPromise = null;

        // Use existing loading promise if one is in progress
        if (loadingPromise) {
          const data = await loadingPromise;
          setResearchData(data);
          setLoading(false);
          return;
        }

        console.log("Loading NCEI CSV data...");

        loadingPromise = (async () => {
          try {
            // Add timeout to prevent hanging
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000); // 5 second timeout

            const response = await fetch("/ncei-microplastics.csv", {
              signal: controller.signal,
            });
            clearTimeout(timeout);

            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status}: ${response.statusText}`,
              );
            }

            const csvContent = await response.text();
            console.log("CSV loaded, parsing...");

            const parsedData = await loadNCEIDataFromCSV(csvContent);

            if (parsedData.length === 0) {
              throw new Error("No valid data points found in CSV");
            }

            console.log(
              `Successfully loaded ${parsedData.length} NCEI data points`,
            );
            cachedData = parsedData; // Cache for future use
            return parsedData;
          } catch (csvError) {
            console.warn("CSV loading failed, using fallback data:", csvError);
            cachedData = extendedNCEIData;
            return extendedNCEIData;
          }
        })();

        const data = await loadingPromise;
        setResearchData(data);

        // Load community reports (these are always available)
        console.log(
          "Loading community reports:",
          sampleCommunityReports.length,
          "reports",
        );
        setCommunityData(sampleCommunityReports);
      } catch (err) {
        console.error("Error in data loading:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        // Use fallback data (optimized for performance)
        setResearchData(extendedNCEIData);
        setCommunityData(sampleCommunityReports);
      } finally {
        setLoading(false);
        loadingPromise = null;
      }
    };

    loadData();
  }, []);

  return {
    // Research data (scientific measurements)
    researchData: optimizedResearchData.sample,
    researchTotalCount: optimizedResearchData.totalCount,
    highPollutionCount: optimizedResearchData.highPollutionCount,

    // Community data (user reports)
    communityData: optimizedCommunityData.sample,
    communityTotalCount: optimizedCommunityData.totalCount,
    activeReports: optimizedCommunityData.activeReports,
    criticalReports: optimizedCommunityData.criticalReports,

    // General status
    loading,
    error,
    isOptimized: optimizedResearchData.sample.length < researchData.length,

    // Add new community report function
    addCommunityReport: (report: Omit<CommunityReportPoint, "id" | "type">) => {
      const newReport: CommunityReportPoint = {
        ...report,
        id: Date.now(),
        type: "community",
      };
      console.log("Adding new community report:", newReport);
      setCommunityData((prev) => {
        const updated = [...prev, newReport];
        console.log("Updated community data:", updated.length, "reports");
        return updated;
      });
    },
  };
}
