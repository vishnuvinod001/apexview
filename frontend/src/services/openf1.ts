
const BASE_URL = "https://api.openf1.org/v1";

export interface Meeting {
  meeting_key: number;
  meeting_name: string;
  meeting_official_name?: string | null;
  circuit_short_name: string;
  circuit_key: number;
  country_name: string;
  country_flag?: string | null;
  location: string;
  date_start: string;
  date_end: string;
  year: number;
  is_cancelled?: boolean;
}

export interface Session {
  session_key: number;
  meeting_key: number;
  session_name: string;
  session_type: string;
  date_start: string;
  date_end: string;
  year: number;
}

export interface Driver {
  driver_number: number;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string;
  headshot_url?: string | null;
}

export interface Lap {
  driver_number: number;
  lap_number: number;
  date_start: string | null;
  lap_duration: number | null;
  is_pit_out_lap: boolean | null;
}

export interface LocationPoint {
  date: string;
  driver_number: number;
  session_key: number;
  x: number;
  y: number;
  z: number;
}

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();

async function apiFetch<T>(
  endpoint: string,
  allowNotFound = false
): Promise<T> {
  if (cache.has(endpoint)) {
    return cache.get(endpoint) as T;
  }

  if (pending.has(endpoint)) {
    return pending.get(endpoint) as Promise<T>;
  }

  const request = (async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(`${BASE_URL}${endpoint}`);

      if (response.status === 404 && allowNotFound) {
        return [] as T;
      }

      if (response.status === 429) {
        const retryAfter = Number(
          response.headers.get("Retry-After")
        );

        const delay =
          retryAfter > 0
            ? retryAfter * 1000
            : 2000 * 2 ** attempt;

        if (attempt === 2) {
          throw new Error(
            "OpenF1 rate limit reached. Try again shortly."
          );
        }

        await new Promise((resolve) =>
          setTimeout(resolve, delay)
        );

        continue;
      }

      if (!response.ok) {
        throw new Error(
          `OpenF1 API error: ${response.status}`
        );
      }

      const data = (await response.json()) as T;

      cache.set(endpoint, data);
      return data;
    }

    throw new Error("OpenF1 request failed.");
  })();

  pending.set(endpoint, request);

  try {
    return await request as T;
  } finally {
    pending.delete(endpoint);
  }
}

export function getMeetings(
  year: number
): Promise<Meeting[]> {
  return apiFetch<Meeting[]>(`/meetings?year=${year}`);
}

export function getSessions(
  meetingKey: number
): Promise<Session[]> {
  return apiFetch<Session[]>(
    `/sessions?meeting_key=${meetingKey}`
  );
}

export function getDrivers(
  sessionKey: number
): Promise<Driver[]> {
  return apiFetch<Driver[]>(
    `/drivers?session_key=${sessionKey}`
  );
}

export function getLaps(
  sessionKey: number,
  driverNumber: number
): Promise<Lap[]> {
  return apiFetch<Lap[]>(
    `/laps?session_key=${sessionKey}&driver_number=${driverNumber}`
  );
}

export function getLocation(
  sessionKey: number,
  start: string,
  end: string
): Promise<LocationPoint[]> {
  const params = new URLSearchParams({
    session_key: String(sessionKey),
    "date>": start,
    "date<": end,
  });

  return apiFetch<LocationPoint[]>(
    `/location?${params.toString()}`,
    true
  );
}

export async function getSessionLocation(
  sessionKey: number,
  start: string,
  end: string
): Promise<LocationPoint[]> {
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();

  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime) ||
    startTime >= endTime
  ) {
    throw new Error("Invalid session time range.");
  }

  const chunkDuration = 10 * 60 * 1000;
  const allPoints: LocationPoint[] = [];

  for (
    let chunkStart = startTime;
    chunkStart < endTime;
    chunkStart += chunkDuration
  ) {
    const chunkEnd = Math.min(
      chunkStart + chunkDuration,
      endTime
    );

    const points = await getLocation(
      sessionKey,
      new Date(chunkStart).toISOString(),
      new Date(chunkEnd).toISOString()
    );

    allPoints.push(...points);

    if (chunkEnd < endTime) {
      await new Promise((resolve) =>
        setTimeout(resolve, 1100)
      );
    }
  }

  const uniquePoints = new Map<string, LocationPoint>();

  for (const point of allPoints) {
    const key = `${point.driver_number}_${point.date}`;
    uniquePoints.set(key, point);
  }

  return Array.from(uniquePoints.values()).sort(
    (a, b) => a.date.localeCompare(b.date)
  );
}
