import { describe, expect, it } from "vitest";
import { calculateMovingAverage, nearestHistoryPoint, uptimeTicks } from "./history-chart";

describe("nearestHistoryPoint", () => {
  it("includes isolated points up to 24 pixels away without bridging gaps", () => {
    const series = [{ tag: "a", points: [{ x: 0, y: 0 }, null, { x: 100, y: 0 }] }];
    expect(nearestHistoryPoint(series, 0, 24)).toEqual({ tag: "a", index: 0 });
    expect(nearestHistoryPoint(series, 0, 24.1)).toBeNull();
    expect(nearestHistoryPoint(series, 50, 0)).toBeNull();
  });

  it("selects the closer diagonal line over a nearby point and snaps to the nearer endpoint", () => {
    const series = [
      { tag: "line", points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] },
      { tag: "point", points: [{ x: 60, y: 58 }] },
    ];
    expect(nearestHistoryPoint(series, 60, 70)).toEqual({ tag: "line", index: 1 });
    expect(nearestHistoryPoint(series, 60, 58)).toEqual({ tag: "point", index: 0 });
    expect(nearestHistoryPoint(series, 40, 35)).toEqual({ tag: "line", index: 0 });
  });
});

describe("uptimeTicks", () => {
  it("uses the lowest plotted value across monitors and ignores gaps", () => {
    expect(uptimeTicks([{ points: [{ ts: 1, uptime: 99 }] }, { points: [{ ts: 1, uptime: null }, { ts: 2, uptime: 80 }] }]))
      .toEqual([80, 85, 90, 95, 100]);
  });

  it.each([[79.9, 75], [0, 0], [100, 99], [99.95, 99]])("covers a minimum of %s", (uptime, lower) => {
    const ticks = uptimeTicks([{ points: [{ ts: 1, uptime }] }]);
    expect(ticks[0]).toBe(lower);
    expect(ticks.at(-1)).toBe(100);
  });
});

describe("calculateMovingAverage", () => {
  it("calculates a trailing average and ignores missing days", () => {
    const points = [
      { ts: 1, uptime: 100 },
      { ts: 2, uptime: 0 },
      { ts: 3, uptime: null },
      { ts: 4, uptime: 50 },
    ];

    expect(calculateMovingAverage(points, 2)).toEqual([
      { ts: 1, uptime: 100 },
      { ts: 2, uptime: 50 },
      { ts: 3, uptime: 0 },
      { ts: 4, uptime: 50 },
    ]);
  });

  it("returns null until a sample is available", () => {
    expect(calculateMovingAverage([{ ts: 1, uptime: null }], 7)).toEqual([{ ts: 1, uptime: null }]);
  });
});