
import { useEffect, useMemo, useRef, useState } from "react";
import type { WheelEvent, PointerEvent } from "react";

import type { Driver, LocationPoint } from "../services/openf1";
import type { ReplayPosition } from "../hooks/useRaceReplay";

interface CircuitMapProps {
  points: LocationPoint[];
  positions: ReplayPosition[];
  drivers: Driver[];
  selectedDriver: number | null;
  onDriverSelect: (driverNumber: number) => void;
}

interface MapPoint {
  x: number;
  y: number;
}

interface RenderedPosition extends MapPoint {
  driverNumber: number;
  color: string;
}

const VIEW_SIZE = 1100;
const PADDING = 100;

function normalizeTeamColor(color?: string | null): string {
  const value = color?.replace("#", "").trim();

  if (value && /^[0-9a-fA-F]{6}$/.test(value)) {
    return `#${value}`;
  }

  return "#ffffff";
}

export default function CircuitMap({
  points,
  positions,
  drivers,
  selectedDriver,
  onDriverSelect,
}: CircuitMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  const dragRef = useRef({
    x: 0,
    y: 0,
    offsetX: 0,
    offsetY: 0,
  });

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFollowing, setIsFollowing] = useState(true);

  // Map driver numbers to their driver information.
  const driverMap = useMemo(() => {
    const map = new Map<number, Driver>();

    for (const driver of drivers) {
      map.set(Number(driver.driver_number), driver);
    }

    return map;
  }, [drivers]);

  // Build the circuit from the driver with the most location records.
  const mapData = useMemo(() => {
    if (points.length < 2) return null;

    const groups = new Map<number, LocationPoint[]>();

    for (const point of points) {
      if (
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        !Number.isFinite(point.driver_number)
      ) {
        continue;
      }

      // LocationPoint uses driver_number.
      const driverNumber = Number(point.driver_number);

      const group = groups.get(driverNumber) ?? [];
      group.push(point);
      groups.set(driverNumber, group);
    }

    const referencePoints = [...groups.values()].sort(
      (a, b) => b.length - a.length
    )[0];

    if (!referencePoints || referencePoints.length < 2) {
      return null;
    }

    const sorted = [...referencePoints].sort(
      (a, b) => Date.parse(a.date) - Date.parse(b.date)
    );

    const minX = Math.min(...sorted.map((point) => point.x));
    const maxX = Math.max(...sorted.map((point) => point.x));
    const minY = Math.min(...sorted.map((point) => point.y));
    const maxY = Math.max(...sorted.map((point) => point.y));

    const rangeX = Math.max(maxX - minX, 1);
    const rangeY = Math.max(maxY - minY, 1);

    const scale =
      (VIEW_SIZE - PADDING * 2) / Math.max(rangeX, rangeY);

    const transform = (x: number, y: number): MapPoint => ({
      x: (x - minX) * scale + PADDING,
      y: (maxY - y) * scale + PADDING,
    });

    // Downsample the circuit path for rendering performance.
    const sampled = sorted.filter(
      (_, index) => index % 4 === 0
    );

    const lastPoint = sorted[sorted.length - 1];

    if (sampled[sampled.length - 1] !== lastPoint) {
      sampled.push(lastPoint);
    }

    const path = sampled
      .map((point, index) => {
        const transformed = transform(point.x, point.y);

        return `${index === 0 ? "M" : "L"} ${transformed.x} ${transformed.y}`;
      })
      .join(" ");

    return {
      path,
      transform,
    };
  }, [points]);

  // Convert replay positions into SVG coordinates and attach team colours.
  const driverPositions = useMemo(() => {
    if (!mapData) return [];

    const uniquePositions = new Map<number, RenderedPosition>();

    for (const position of positions) {
      // ReplayPosition uses driverNumber (camelCase).
      const driverNumber = Number(position.driverNumber);

      if (
        !Number.isFinite(driverNumber) ||
        !Number.isFinite(position.x) ||
        !Number.isFinite(position.y)
      ) {
        continue;
      }

      const transformed = mapData.transform(
        position.x,
        position.y
      );

      const driver = driverMap.get(driverNumber);

      uniquePositions.set(driverNumber, {
        driverNumber,
        x: transformed.x,
        y: transformed.y,
        color: normalizeTeamColor(driver?.team_colour),
      });
    }

    return Array.from(uniquePositions.values());
  }, [positions, mapData, driverMap]);

  // Follow the selected driver during replay.
  useEffect(() => {
    if (!isFollowing || selectedDriver === null) return;

    const selectedPosition = driverPositions.find(
      (position) => position.driverNumber === selectedDriver
    );

    if (!selectedPosition) return;

    setOffset({
      x: VIEW_SIZE / 2 - selectedPosition.x * zoom,
      y: VIEW_SIZE / 2 - selectedPosition.y * zoom,
    });
  }, [driverPositions, selectedDriver, zoom, isFollowing]);

  // Zoom towards the mouse pointer.
  const handleWheel = (event: WheelEvent<SVGSVGElement>) => {
    event.preventDefault();
    setIsFollowing(false);

    const rect = event.currentTarget.getBoundingClientRect();

    const mouseX =
      ((event.clientX - rect.left) / rect.width) * VIEW_SIZE;

    const mouseY =
      ((event.clientY - rect.top) / rect.height) * VIEW_SIZE;

    const nextZoom = Math.min(
      Math.max(
        zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15),
        0.5
      ),
      8
    );

    const ratio = nextZoom / zoom;

    setOffset((current) => ({
      x: mouseX - (mouseX - current.x) * ratio,
      y: mouseY - (mouseY - current.y) * ratio,
    }));

    setZoom(nextZoom);
  };

  // Start dragging the circuit.
  const handlePointerDown = (
    event: PointerEvent<SVGSVGElement>
  ) => {
    if (event.button !== 0) return;

    setIsFollowing(false);
    setIsDragging(true);

    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // Move the circuit.
  const handlePointerMove = (
    event: PointerEvent<SVGSVGElement>
  ) => {
    if (!isDragging) return;

    const rect = event.currentTarget.getBoundingClientRect();

    const scaleX = VIEW_SIZE / rect.width;
    const scaleY = VIEW_SIZE / rect.height;

    setOffset({
      x:
        dragRef.current.offsetX +
        (event.clientX - dragRef.current.x) * scaleX,
      y:
        dragRef.current.offsetY +
        (event.clientY - dragRef.current.y) * scaleY,
    });
  };

  const handlePointerUp = (
    event: PointerEvent<SVGSVGElement>
  ) => {
    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Reset zoom and enable driver following.
  const resetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setIsFollowing(true);
  };

  if (!mapData) {
    return (
      <div className="flex min-h-[520px] items-center justify-center rounded-xl bg-[#090d14] text-gray-400">
        Not enough location data to draw this circuit yet.
      </div>
    );
  }

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-xl bg-[#090d14]">
      {/* Map controls */}
      <div className="absolute right-4 top-4 z-10 flex gap-2">
        <button
          onClick={() =>
            setZoom((current) => Math.min(current * 1.2, 8))
          }
          className="rounded-lg bg-[#1b2432] px-3 py-2 text-white hover:bg-[#293548]"
        >
          +
        </button>

        <button
          onClick={() =>
            setZoom((current) => Math.max(current / 1.2, 0.5))
          }
          className="rounded-lg bg-[#1b2432] px-3 py-2 text-white hover:bg-[#293548]"
        >
          −
        </button>

        <button
          onClick={resetView}
          className="rounded-lg bg-[#1b2432] px-3 py-2 text-sm text-white hover:bg-[#293548]"
        >
          Reset
        </button>
      </div>

      {/* Circuit and driver positions */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
        className={`h-full w-full touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <g
          transform={`translate(${offset.x} ${offset.y}) scale(${zoom})`}
        >
          {/* Circuit outer border */}
          <path
            d={mapData.path}
            fill="none"
            stroke="#343d4b"
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Circuit centre line */}
          <path
            d={mapData.path}
            fill="none"
            stroke="#a8b0bd"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Driver dots */}
          {driverPositions.map((position) => {
            const selected =
              position.driverNumber === selectedDriver;

            return (
              <g
                key={position.driverNumber}
                className="cursor-pointer"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => {
                  onDriverSelect(position.driverNumber);
                  setIsFollowing(true);
                }}
              >
                {selected && (
                  <circle
                    cx={position.x}
                    cy={position.y}
                    r="13"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                )}

                <circle
                  cx={position.x}
                  cy={position.y}
                  r={selected ? 7 : 5}
                  fill={position.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
