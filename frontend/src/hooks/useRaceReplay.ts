
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { LocationPoint } from "../services/openf1";

export interface ReplayPosition {
  driverNumber: number;
  x: number;
  y: number;
  z: number;
}

interface TimedPoint {
  time: number;
  x: number;
  y: number;
  z: number;
}

export function useRaceReplay(points: LocationPoint[]) {
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const timeRef = useRef<number | null>(null);

  // Group and sort location records by driver.
  const driverData = useMemo(() => {
    const grouped = new Map<number, TimedPoint[]>();

    for (const point of points) {
      const time = new Date(point.date).getTime();

      if (!Number.isFinite(time)) continue;

      const driverPoints = grouped.get(point.driver_number) ?? [];

      driverPoints.push({
        time,
        x: point.x,
        y: point.y,
        z: point.z,
      });

      grouped.set(point.driver_number, driverPoints);
    }

    for (const driverPoints of grouped.values()) {
      driverPoints.sort((a, b) => a.time - b.time);
    }

    return grouped;
  }, [points]);

  // Determine replay boundaries from actual recorded data.
  const timeBounds = useMemo(() => {
    let start = Infinity;
    let end = -Infinity;

    for (const driverPoints of driverData.values()) {
      if (driverPoints.length === 0) continue;

      start = Math.min(start, driverPoints[0].time);
      end = Math.max(end, driverPoints[driverPoints.length - 1].time);
    }

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return { start: null, end: null };
    }

    return { start, end };
  }, [driverData]);

  const startTime = timeBounds.start;
  const endTime = timeBounds.end;

  // Reset replay when a new session is loaded.
  useEffect(() => {
    setIsPlaying(false);
    setPlaybackSpeed(1);

    timeRef.current = startTime;
    setCurrentTime(startTime);
  }, [startTime, endTime]);

  // Find a driver's interpolated position at a timestamp.
  const getPositionAtTime = useCallback(
    (driverPoints: TimedPoint[], timestamp: number) => {
      let low = 0;
      let high = driverPoints.length - 1;

      if (driverPoints.length === 0) return null;

      while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const point = driverPoints[middle];

        if (point.time < timestamp) {
          low = middle + 1;
        } else if (point.time > timestamp) {
          high = middle - 1;
        } else {
          return point;
        }
      }

      const before = driverPoints[high];
      const after = driverPoints[low];

      if (!before || !after) return null;

      const gap = after.time - before.time;

      // Avoid displaying stale positions across large data gaps.
      if (gap <= 0 || gap > 10000) return null;

      const progress = (timestamp - before.time) / gap;

      return {
        x: before.x + (after.x - before.x) * progress,
        y: before.y + (after.y - before.y) * progress,
        z: before.z + (after.z - before.z) * progress,
      };
    },
    []
  );

  // Calculate every driver's position at the shared replay timestamp.
  const positions = useMemo<ReplayPosition[]>(() => {
    if (currentTime === null) return [];

    const result: ReplayPosition[] = [];

    for (const [driverNumber, driverPoints] of driverData) {
      const position = getPositionAtTime(driverPoints, currentTime);

      if (!position) continue;

      result.push({
        driverNumber,
        ...position,
      });
    }

    return result;
  }, [currentTime, driverData, getPositionAtTime]);

  // Playback clock.
  useEffect(() => {
    if (!isPlaying || startTime === null || endTime === null) {
      return;
    }

    let animationFrame = 0;
    let previousFrame = 0;
    let lastUpdate = 0;

    const animate = (now: number) => {
      if (!previousFrame) previousFrame = now;

      const delta = now - previousFrame;
      previousFrame = now;

      // Update React state at approximately 30 FPS.
      if (now - lastUpdate >= 33) {
        lastUpdate = now;

        const current = timeRef.current ?? startTime;
        const next = Math.min(
          current + delta * playbackSpeed,
          endTime
        );

        timeRef.current = next;
        setCurrentTime(next);

        if (next >= endTime) {
          setIsPlaying(false);
          return;
        }
      }

      animationFrame = requestAnimationFrame(animate);
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [isPlaying, playbackSpeed, startTime, endTime]);

  const play = useCallback(() => {
    if (startTime === null || endTime === null) return;

    if ((timeRef.current ?? startTime) >= endTime) {
      timeRef.current = startTime;
      setCurrentTime(startTime);
    }

    setIsPlaying(true);
  }, [startTime, endTime]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  const seek = useCallback(
    (timestamp: number) => {
      if (startTime === null || endTime === null) return;

      const next = Math.min(
        endTime,
        Math.max(startTime, timestamp)
      );

      timeRef.current = next;
      setCurrentTime(next);
    },
    [startTime, endTime]
  );

  const reset = useCallback(() => {
    pause();

    if (startTime !== null) {
      timeRef.current = startTime;
      setCurrentTime(startTime);
    }
  }, [pause, startTime]);

  const duration =
    startTime !== null && endTime !== null
      ? endTime - startTime
      : 0;

  const progress =
    currentTime !== null && duration > 0 && startTime !== null
      ? ((currentTime - startTime) / duration) * 100
      : 0;

  return {
    currentTime,
    startTime,
    endTime,
    duration,
    progress,
    isPlaying,
    playbackSpeed,
    positions,
    play,
    pause,
    togglePlay,
    seek,
    reset,
    setPlaybackSpeed,
  };
}
