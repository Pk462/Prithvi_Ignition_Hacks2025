// Data types for the dual data system

export interface ResearchDataPoint {
  id: number;
  lat: number;
  lng: number;
  concentration: number;
  unit: string;
  concentrationClass: string;
  concentrationRange: string;
  location: string;
  ocean: string;
  samplingMethod: string;
  meshSize: number;
  date: string;
  organization: string;
  reference: string;
  trend: string;
  sources: string[];
  type: "research";
  chemicalType:
    | "microplastics"
    | "pesticides"
    | "heavy_metals"
    | "pharmaceuticals"
    | "other";
  detailsUrl?: string;
}

export interface CommunityReportPoint {
  id: number;
  lat: number;
  lng: number;
  location: string;
  reportType:
    | "pesticide_spill"
    | "chemical_runoff"
    | "debris_accumulation"
    | "oil_spill"
    | "sewage_discharge"
    | "fish_kill"
    | "other";
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  date: string;
  reportedBy: string;
  contactInfo?: string;
  verified: boolean;
  photos?: string[];
  type: "community";
  status: "active" | "resolved" | "investigating";
}

export type DataPoint = ResearchDataPoint | CommunityReportPoint;

export interface DataLayer {
  id: string;
  name: string;
  enabled: boolean;
  data: DataPoint[];
  color: string;
  icon: string;
}

export const getPointColor = (point: DataPoint): string => {
  if (point.type === "research") {
    const researchPoint = point as ResearchDataPoint;
    if (researchPoint.concentration < 0.3) return "#22c55e"; // green
    if (researchPoint.concentration < 0.6) return "#eab308"; // yellow
    if (researchPoint.concentration < 0.8) return "#ef4444"; // red
    return "#a21caf"; // purple for critical
  } else {
    const communityPoint = point as CommunityReportPoint;
    switch (communityPoint.severity) {
      case "low":
        return "#3b82f6"; // blue
      case "medium":
        return "#f59e0b"; // amber
      case "high":
        return "#ef4444"; // red
      case "critical":
        return "#dc2626"; // dark red
    }
  }
};

export const getPointIcon = (point: DataPoint): string => {
  if (point.type === "research") {
    return "🔬";
  } else {
    const communityPoint = point as CommunityReportPoint;
    switch (communityPoint.reportType) {
      case "pesticide_spill":
        return "☢️";
      case "chemical_runoff":
        return "🧪";
      case "debris_accumulation":
        return "🗑️";
      case "oil_spill":
        return "🛢️";
      case "sewage_discharge":
        return "🚰";
      case "fish_kill":
        return "🐟";
      default:
        return "⚠️";
    }
  }
};

export const formatReportType = (reportType: string): string => {
  return reportType
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};
