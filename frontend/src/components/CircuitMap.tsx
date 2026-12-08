
import { useEffect, useMemo, useRef, useState } from "react";
import type { WheelEvent, PointerEvent } from "react";

import type { Driver, LocationPoint } from "../services/openf1";
import type { ReplayPosition } from "../hooks/useRaceReplay";

interface CircuitMapProps {
  points: LocationPoint[];
  positions: ReplayPosition[];
  drivers: Driver[];
  selectedDriver: number | null;
  onDriverSelect: (number: number) => void;
}

interface TrackPoint {
  x: number;
  y: number;
}

export default function CircuitMap({
  points,
  positions,
  drivers,
  selectedDriver,
  onDriverSelect,
}: CircuitMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const previousDriver = useRef<number | null>(null);

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [isFollowing, setIsFollowing] = useState(true);
  const [lastPointer, setLastPointer] = useState({ x: 0, y: 0 });

  const referenceDriver = drivers[0]?.driver_number;

  // Build the circuit from recorded reference-driver coordinates.
  const mapData = useMemo(() => {
    if (!points.length || referenceDriver === undefined) return null;

    const referencePoints = points
      .filter((p) => p.driver_number === referenceDriver)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (referencePoints.length < 2) return null;

    const minX = Math.min(...referencePoints.map((p) => p.x));
    const maxX = Math.max(...referencePoints.map((p) => p.x));
    const minY = Math.min(...referencePoints.map((p) => p.y));
    const maxY = Math.max(...referencePoints.map((p) => p.y));

    const padding = 100;
    const scale = 900 / Math.max(maxX - minX, maxY - minY, 1);

    const transform = (x: number, y: number): TrackPoint => ({
      x: (x - minX) * scale + padding,
      y: (maxY - y) * scale + padding,
    });

    // Downsample the track path to reduce SVG rendering work.
    const track = referencePoints.filter(
      (_, index) => index % 4 === 0
    );

    const path = track
      .map((point, index) => {
        const transformed = transform(point.x, point.y);
        return `${index === 0 ? "M" : "L"} ${transformed.x} ${transformed.y}`;
      })
      .join(" ");

    return {
      path,
      transform,
      width: 1100,
      height: 1100,
    };
  }, [points, referenceDriver]);

  // Convert replay positions into SVG coordinates.
  const dots = useMemo(() => {
    if (!mapData) return [];

    return positions.map((position) => ({
      driverNumber: position.driverNumber,
      ...mapData.transform(position.x, position.y),
    }));
  }, [positions, mapData]);

  const followDriver = (driverNumber: number) => {
    const dot = dots.find(
      (item) => item.driverNumber === driverNumber
    );

    if (!dot || !mapData) return;

    const nextZoom = 3;

    setZoom(nextZoom);
    setOffset({
      x: dot.x - mapData.width / (2 * nextZoom),
      y: dot.y - mapData.height / (2 * nextZoom),
    });

    setIsFollowing(true);
  };

  // Follow the selected driver as its position changes.
  useEffect(() => {
    if (selectedDriver === null || !mapData) return;

    if (previousDriver.current !== selectedDriver) {
      previousDriver.current = selectedDriver;
      setIsFollowing(true);
    }

    if (isFollowing) {
      const dot = dots.find(
        (item) => item.driverNumber === selectedDriver
      );

      if (dot) {
        setOffset({
          x: dot.x - mapData.width / (2 * zoom),
          y: dot.y - mapData.height / (2 * zoom),
        });
      }
    }
  }, [selectedDriver, dots, mapData, isFollowing, zoom]);

  const resetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setIsFollowing(false);
  };

  const handleWheel = (e: WheelEvent<SVGSVGElement>) => {
    if (!mapData) return;

    e.preventDefault();

    const rect = e.currentTarget.getBoundingClientRect();

    const mouseX = (e.clientX - rect.left) / rect.width;
    const mouseY = (e.clientY - rect.top) / rect.height;

    const nextZoom = Math.min(
      8,
      Math.max(1, zoom * (e.deltaY < 0 ? 1.2 : 0.8))
    );

    const worldX = offset.x + mouseX * mapData.width / zoom;
    const worldY = offset.y + mouseY * mapData.height / zoom;

    setZoom(nextZoom);
    setOffset({
      x: worldX - mouseX * mapData.width / nextZoom,
      y: worldY - mouseY * mapData.height / nextZoom,
    });

    setIsFollowing(false);
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;

    setDragging(true);
    setIsFollowing(false);
    setLastPointer({ x: e.clientX, y: e.clientY });

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging || !mapData || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();

    const dx =
      ((e.clientX - lastPointer.x) / rect.width) *
      (mapData.width / zoom);

    const dy =
      ((e.clientY - lastPointer.y) / rect.height) *
      (mapData.height / zoom);

    setOffset((current) => ({
      x: current.x - dx,
      y: current.y - dy,
    }));

    setLastPointer({ x: e.clientX, y: e.clientY });
  };

  if (!mapData) {
    return (
      <div className="h-[520px] flex items-center justify-center bg-[#101116] rounded-xl text-gray-500">
        Not enough location data to draw this circuit yet.
      </div>
    );
  }

  return (
    <div className="bg-[#101116] border border-white/10 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div>
          <h3 className="text-white font-semibold">Circuit replay</h3>
          <p className="text-gray-500 text-xs mt-1">
            {positions.length} drivers positioned at current replay time
          </p>
        </div>

        <div className="flex gap-2">
          {!isFollowing && selectedDriver !== null && (
            <button
              onClick={() => followDriver(selectedDriver)}
              className="text-xs text-gray-300 border border-white/10 rounded-lg px-3 py-2 hover:bg-white/10"
            >
              Follow driver
            </button>
          )}

          <button
            onClick={resetView}
            className="text-xs text-gray-400 hover:text-white border border-white/10 rounded-lg px-3 py-2"
          >
            Reset view
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${offset.x} ${offset.y} ${mapData.width / zoom} ${mapData.height / zoom}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-[520px] touch-none cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <path
          d={mapData.path}
          fill="none"
          stroke="#343944"
          strokeWidth="30"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d={mapData.path}
          fill="none"
          stroke="#a1a1aa"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {dots.map((dot) => {
          const driver = drivers.find(
            (d) => d.driver_number === dot.driverNumber
          );

          if (!driver) return null;

          const active = selectedDriver === dot.driverNumber;

          return (
            <g
              key={dot.driverNumber}
              onClick={(e) => {
                e.stopPropagation();
                onDriverSelect(dot.driverNumber);
              }}
              className="cursor-pointer"
            >
              {active && (
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r="13"
                  fill={`#${driver.team_colour}`}
                  opacity="0.2"
                />
              )}

              <circle
                cx={dot.x}
                cy={dot.y}
                r={active ? 6 : 4}
                fill={`#${driver.team_colour}`}
                stroke="#ffffff"
                strokeWidth={active ? 1.5 : 0.5}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
