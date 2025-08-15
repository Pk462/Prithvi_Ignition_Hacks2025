// CSV Parser for NCEI microplastic data
export interface NCEIDataPoint {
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
}

export function parseCSVLine(line: string): string[] {
  // Handle tab-separated values (TSV) as used in NCEI data
  return line.split("\t").map((field) => field.trim());
}

export function convertNCEIRowToDataPoint(
  row: string[],
  index: number,
): NCEIDataPoint {
  const lat = parseFloat(row[1]) || 0;
  const lng = parseFloat(row[2]) || 0;
  const concentration = parseFloat(row[20]) || 0;

  // Normalize concentration for visualization (keep original scale but cap at 1)
  const normalizedConcentration = Math.min(concentration, 1);

  // Generate meaningful location name
  const locationParts = [
    row[8]?.trim(), // Beach Location
    row[7]?.trim(), // State
    row[6]?.trim(), // Country
    row[4]?.trim(), // Region
  ].filter(Boolean);

  const location =
    locationParts.length > 0
      ? locationParts.join(", ")
      : `${row[3]} Sample ${index}`;

  // Determine trend based on concentration level
  const trend =
    concentration > 0.01
      ? "increasing"
      : concentration > 0.001
        ? "stable"
        : "decreasing";

  // Generate sources based on location and data
  const sources = generateSources(location, row[3], concentration);

  return {
    id: parseInt(row[0]) || index,
    lat,
    lng,
    concentration: normalizedConcentration,
    unit: row[21] || "pieces/m3",
    concentrationClass: row[23] || "Unknown",
    concentrationRange: row[22] || "0-1",
    location,
    ocean: row[3] || "Unknown Ocean",
    samplingMethod: row[13] || "Unknown",
    meshSize: parseFloat(row[14]) || 0,
    date: row[34] || "Unknown Date", // Date is at index 34
    organization: row[27] || "Unknown Organization",
    reference: row[24] || "NCEI Database",
    trend,
    sources,
  };
}

function generateSources(
  location: string,
  ocean: string,
  concentration: number,
): string[] {
  const sources: string[] = [];

  // Add sources based on location keywords
  const locationLower = location.toLowerCase();

  if (locationLower.includes("harbor") || locationLower.includes("port")) {
    sources.push("Port activity", "Shipping");
  }

  if (locationLower.includes("urban") || locationLower.includes("city")) {
    sources.push("Urban runoff");
  }

  if (locationLower.includes("coast") || locationLower.includes("beach")) {
    sources.push("Coastal erosion", "Tourism");
  }

  if (locationLower.includes("river") || locationLower.includes("outflow")) {
    sources.push("River discharge", "Land-based pollution");
  }

  if (locationLower.includes("industrial") || concentration > 0.7) {
    sources.push("Industrial discharge");
  }

  // Add ocean-specific sources
  if (ocean.includes("Atlantic")) {
    sources.push("Atlantic currents");
  } else if (ocean.includes("Pacific")) {
    sources.push("Pacific circulation");
  }

  // Default sources if none identified
  if (sources.length === 0) {
    sources.push("Marine debris", "Ocean currents");
  }

  return sources;
}

export async function loadNCEIDataFromCSV(
  csvContent: string,
): Promise<NCEIDataPoint[]> {
  const lines = csvContent.split("\n").filter((line) => line.trim());
  const data: NCEIDataPoint[] = [];

  console.log(`Processing ${lines.length} lines from CSV`);

  // Skip header row
  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVLine(lines[i]);
    if (row.length >= 30) {
      // Reduce minimum columns requirement
      try {
        const dataPoint = convertNCEIRowToDataPoint(row, i);
        // Only add points with valid coordinates
        if (dataPoint.lat !== 0 && dataPoint.lng !== 0) {
          data.push(dataPoint);
        }
      } catch (error) {
        console.warn(`Failed to parse row ${i}:`, error);
      }
    }
  }

  console.log(`Successfully parsed ${data.length} data points`);
  return data;
}
