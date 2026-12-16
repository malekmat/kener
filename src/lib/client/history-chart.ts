export interface UptimePoint {
  ts: number;
  uptime: number | null;
}

type ChartPoint = { x: number; y: number };

export function nearestHistoryPoint(
  series: { tag: string; points: (ChartPoint | null)[] }[],
  x: number,
  y: number,
) {
  let bestDistance = 24 ** 2;
  let nearest: { tag: string; index: number } | null = null;
  for (const { tag, points } of series) {
    for (let i = 0; i < points.length; i++) {
      const end = points[i];
      if (!end) continue;
      const start = points[i - 1] ?? end;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      // Project onto the visible segment, then snap the tooltip to a real sample.
      const t = lengthSquared
        ? Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared))
        : 1;
      const distance = (x - start.x - t * dx) ** 2 + (y - start.y - t * dy) ** 2;
      if (distance <= bestDistance) {
        bestDistance = distance;
        nearest = { tag, index: t < 0.5 ? i - 1 : i };
      }
    }
  }
  return nearest;
}

export function uptimeTicks(series: { points: UptimePoint[] }[]): number[] {
  let minimum = 100;
  for (const { points } of series) {
    for (const { uptime } of points) {
      if (uptime !== null && Number.isFinite(uptime)) minimum = Math.min(minimum, uptime);
    }
  }

  const span = Math.min(100, Math.max(1, 100 - minimum));
  const step = [0.2, 0.5, 1, 2, 2.5, 5, 10, 20].find((size) => span <= size * 6) ?? 20;
  const intervals = Math.ceil(span / step);
  return Array.from({ length: intervals + 1 }, (_, index) => 100 - (intervals - index) * step);
}

export const calculateMovingAverage = (points: UptimePoint[], windowDays: number): UptimePoint[] => {
  const windowSize = Math.max(1, Math.floor(windowDays));

  return points.map((point, index) => {
    const values = points
      .slice(Math.max(0, index - windowSize + 1), index + 1)
      .map((item) => item.uptime)
      .filter((value): value is number => value !== null && Number.isFinite(value));

    return {
      ts: point.ts,
      uptime: values.length ? values.reduce((total, value) => total + value, 0) / values.length : null,
    };
  });
};