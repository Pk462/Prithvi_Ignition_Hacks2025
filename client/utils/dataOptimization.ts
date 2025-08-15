import { NCEIDataPoint } from "./csvParser";

// Performance optimization utilities
export interface OptimizedDataset {
  sample: NCEIDataPoint[];
  totalCount: number;
  highPollutionCount: number;
  representativePoints: NCEIDataPoint[];
}

/**
 * Sample data points for performance while maintaining geographical and pollution diversity
 */
export function optimizeDataForDisplay(
  data: NCEIDataPoint[],
  maxPoints: number = 10,
): OptimizedDataset {
  if (data.length <= maxPoints) {
    return {
      sample: data,
      totalCount: data.length,
      highPollutionCount: data.filter((p) => p.concentration > 0.01).length,
      representativePoints: data,
    };
  }

  // Sort by concentration to ensure we get high-pollution points
  const sortedByPollution = [...data].sort(
    (a, b) => b.concentration - a.concentration,
  );

  // Get high pollution points (top 40% or at least 5 points for small datasets)
  const highPollutionCount = Math.max(
    Math.min(5, maxPoints),
    Math.floor(maxPoints * 0.4),
  );
  const highPollutionPoints = sortedByPollution.slice(0, highPollutionCount);

  // Get geographical diversity by sampling across lat/lng ranges
  const remainingPoints = data.filter((p) => !highPollutionPoints.includes(p));
  const geographicalSample = sampleGeographically(
    remainingPoints,
    maxPoints - highPollutionCount,
  );

  const sample = [...highPollutionPoints, ...geographicalSample];

  return {
    sample,
    totalCount: data.length,
    highPollutionCount: data.filter((p) => p.concentration > 0.01).length,
    representativePoints: sample,
  };
}

/**
 * Sample points to ensure geographical diversity
 */
function sampleGeographically(
  points: NCEIDataPoint[],
  count: number,
): NCEIDataPoint[] {
  if (points.length <= count) return points;

  // Create a grid and sample from each cell
  const latRange = {
    min: Math.min(...points.map((p) => p.lat)),
    max: Math.max(...points.map((p) => p.lat)),
  };
  const lngRange = {
    min: Math.min(...points.map((p) => p.lng)),
    max: Math.max(...points.map((p) => p.lng)),
  };

  const gridSize = Math.ceil(Math.sqrt(count));
  const latStep = (latRange.max - latRange.min) / gridSize;
  const lngStep = (lngRange.max - lngRange.min) / gridSize;

  const sampled: NCEIDataPoint[] = [];

  for (let i = 0; i < gridSize && sampled.length < count; i++) {
    for (let j = 0; j < gridSize && sampled.length < count; j++) {
      const cellLat = latRange.min + i * latStep;
      const cellLng = lngRange.min + j * lngStep;

      // Find points in this grid cell
      const cellPoints = points.filter(
        (p) =>
          p.lat >= cellLat &&
          p.lat < cellLat + latStep &&
          p.lng >= cellLng &&
          p.lng < cellLng + lngStep,
      );

      if (cellPoints.length > 0) {
        // Pick the point with highest concentration in this cell
        const bestPoint = cellPoints.reduce((max, point) =>
          point.concentration > max.concentration ? point : max,
        );
        sampled.push(bestPoint);
      }
    }
  }

  // If we need more points, add random ones
  const remaining = points.filter((p) => !sampled.includes(p));
  while (sampled.length < count && remaining.length > 0) {
    const randomIndex = Math.floor(Math.random() * remaining.length);
    sampled.push(remaining.splice(randomIndex, 1)[0]);
  }

  return sampled;
}

/**
 * Process data in chunks to avoid blocking the main thread
 */
export async function processDataInChunks<T, R>(
  data: T[],
  processor: (chunk: T[]) => R[],
  chunkSize: number = 100,
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    const chunkResults = processor(chunk);
    results.push(...chunkResults);

    // Yield control to prevent blocking
    if (i + chunkSize < data.length) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return results;
}

/**
 * Debounce function to limit frequency of expensive operations
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number,
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}
