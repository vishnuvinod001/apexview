
import { useEffect, useState } from "react";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import RaceSelector from "./components/RaceSelector";
import SessionSelector from "./components/SessionSelector";
import CircuitMap from "./components/CircuitMap";

import { useRaceReplay } from "./hooks/useRaceReplay";

import {
  getMeetings,
  getSessions,
  getDrivers,
  getSessionLocation,
  type Meeting,
  type Session,
  type Driver,
  type LocationPoint,
} from "./services/openf1";

function App() {
  const [activePage, setActivePage] = useState("Overview");

  const [selectedSeason, setSelectedSeason] = useState(2025);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingKey, setSelectedMeetingKey] = useState<number | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSessionKey, setSelectedSessionKey] = useState<number | null>(null);

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriverNumber, setSelectedDriverNumber] = useState<number | null>(null);

  const [locationPoints, setLocationPoints] = useState<LocationPoint[]>([]);

  const [meetingsLoading, setMeetingsLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [driversLoading, setDriversLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [error, setError] = useState("");

  // Prepare replay engine.
  const replay = useRaceReplay(locationPoints);

  // Fetch meetings when season changes.
  useEffect(() => {
    let cancelled = false;

    async function loadMeetings() {
      setMeetingsLoading(true);
      setMeetings([]);
      setSelectedMeetingKey(null);
      setSessions([]);
      setSelectedSessionKey(null);
      setDrivers([]);
      setLocationPoints([]);
      setSelectedDriverNumber(null);
      setError("");

      try {
        const data = await getMeetings(selectedSeason);

        if (cancelled) return;

        const grandPrix = data.filter(
          (meeting) =>
            !meeting.is_cancelled &&
            !meeting.meeting_name.toLowerCase().includes("testing")
        );

        setMeetings(grandPrix);
        setSelectedMeetingKey(grandPrix[0]?.meeting_key ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load races.");
        }
      } finally {
        if (!cancelled) setMeetingsLoading(false);
      }
    }

    loadMeetings();

    return () => {
      cancelled = true;
    };
  }, [selectedSeason]);

  // Fetch sessions when Grand Prix changes.
  useEffect(() => {
    if (selectedMeetingKey === null) return;

    const meetingKey = selectedMeetingKey;
    let cancelled = false;

    async function loadSessions() {
      setSessionsLoading(true);
      setSessions([]);
      setSelectedSessionKey(null);
      setDrivers([]);
      setLocationPoints([]);
      setSelectedDriverNumber(null);
      setError("");

      try {
        const data = await getSessions(meetingKey);

        if (cancelled) return;

        setSessions(data);

        const defaultSession =
          data.find((session) => session.session_name === "Race") ?? data[0];

        setSelectedSessionKey(defaultSession?.session_key ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load sessions.");
        }
      } finally {
        if (!cancelled) setSessionsLoading(false);
      }
    }

    loadSessions();

    return () => {
      cancelled = true;
    };
  }, [selectedMeetingKey]);

  // Fetch drivers when session changes.
  useEffect(() => {
    if (selectedSessionKey === null) return;

    const sessionKey = selectedSessionKey;
    let cancelled = false;

    async function loadDrivers() {
      setDriversLoading(true);
      setDrivers([]);
      setSelectedDriverNumber(null);
      setError("");

      try {
        const data = await getDrivers(sessionKey);

        if (cancelled) return;

        const uniqueDrivers = Array.from(
          new Map(data.map((driver) => [driver.driver_number, driver])).values()
        ).sort((a, b) => a.driver_number - b.driver_number);

        setDrivers(uniqueDrivers);
        setSelectedDriverNumber(uniqueDrivers[0]?.driver_number ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load drivers.");
        }
      } finally {
        if (!cancelled) setDriversLoading(false);
      }
    }

    loadDrivers();

    return () => {
      cancelled = true;
    };
  }, [selectedSessionKey]);

  // Fetch the complete selected session's location history.
  useEffect(() => {
    if (selectedSessionKey === null) return;

    const session = sessions.find(
      (item) => item.session_key === selectedSessionKey
    );

    if (!session) return;

    // Capture values before entering the async function.
    const sessionKey = session.session_key;
    const sessionStart = session.date_start;
    const sessionEnd = session.date_end;

    let cancelled = false;

    async function loadSessionLocation() {
      setLocationLoading(true);
      setLocationPoints([]);
      setError("");

      try {
        const data = await getSessionLocation(
          sessionKey,
          sessionStart,
          sessionEnd
        );

        if (cancelled) return;

        if (data.length === 0) {
          throw new Error("No location data available for this session.");
        }

        setLocationPoints(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load session location data."
          );
        }
      } finally {
        if (!cancelled) setLocationLoading(false);
      }
    }

    loadSessionLocation();

    return () => {
      cancelled = true;
    };
  }, [selectedSessionKey, sessions]);

  const selectedMeeting = meetings.find(
    (meeting) => meeting.meeting_key === selectedMeetingKey
  );

  const selectedSession = sessions.find(
    (session) => session.session_key === selectedSessionKey
  );

  return (
    <div className="min-h-screen bg-[#0b0c10] flex">
      <Sidebar
        activePage={activePage}
        onPageChange={setActivePage}
      />

      <main className="flex-1 min-w-0">
        <Header />

        <div className="px-8 py-6 border-b border-white/10">
          <RaceSelector
            meetings={meetings}
            selectedSeason={selectedSeason}
            selectedMeetingKey={selectedMeetingKey}
            onSeasonChange={setSelectedSeason}
            onMeetingChange={setSelectedMeetingKey}
            loading={meetingsLoading}
          />
        </div>

        <SessionSelector
          sessions={sessions}
          selectedSessionKey={selectedSessionKey}
          onSessionChange={setSelectedSessionKey}
          loading={sessionsLoading}
        />

        <section className="p-8">
          <div className="mb-8">
            <p className="text-red-500 text-xs font-semibold uppercase tracking-widest mb-2">
              {selectedSeason} Season
            </p>

            <h2 className="text-3xl font-bold text-white">
              {selectedMeeting?.meeting_name ?? "Select a Grand Prix"}
            </h2>

            <p className="text-gray-400 mt-2">
              {selectedSession
                ? `${selectedSession.session_name} · ${selectedMeeting?.circuit_short_name}`
                : "Select a session"}
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { title: "Season", value: selectedSeason },
              { title: "Grand Prix", value: selectedMeeting?.meeting_name ?? "—" },
              { title: "Session", value: selectedSession?.session_name ?? "—" },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-[#14161d] border border-white/10 rounded-xl p-6"
              >
                <p className="text-gray-500 text-sm">{item.title}</p>
                <h3 className="text-white text-xl font-semibold mt-3">
                  {item.value}
                </h3>
              </div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3">
              {locationLoading || driversLoading ? (
                <div className="h-[520px] flex flex-col items-center justify-center bg-[#101116] rounded-xl text-gray-400 gap-3">
                  <div className="animate-spin w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full" />
                  <p>Loading historical session data...</p>
                  <p className="text-xs text-gray-600">
                    Large sessions may take a little while.
                  </p>
                </div>
              ) : (
                <CircuitMap
                  points={locationPoints}
                  positions={replay.positions}
                  drivers={drivers}
                  selectedDriver={selectedDriverNumber}
                  onDriverSelect={setSelectedDriverNumber}
                />
              )}
            </div>

            <div className="bg-[#101116] rounded-xl border border-white/10 p-4">
              <h3 className="text-white font-semibold mb-4">
                Drivers ({drivers.length})
              </h3>

              {driversLoading ? (
                <p className="text-gray-500 text-sm">Loading drivers...</p>
              ) : (
                <div className="space-y-2 max-h-[480px] overflow-y-auto">
                  {drivers.map((driver) => (
                    <button
                      key={driver.driver_number}
                      onClick={() => setSelectedDriverNumber(driver.driver_number)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                        selectedDriverNumber === driver.driver_number
                          ? "bg-white/10"
                          : "hover:bg-white/5"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: `#${driver.team_colour}` }}
                      />

                      <span className="text-white text-sm flex-1">
                        {driver.name_acronym}
                      </span>

                      <span className="text-gray-500 text-xs">
                        #{driver.driver_number}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {locationPoints.length > 0 && (
            <p className="text-xs text-gray-600 mt-4">
              Loaded {locationPoints.length.toLocaleString()} location records
              for this session.
            </p>
          )}

          {locationPoints.length > 0 && (
            <div className="mt-6 bg-[#14161d] border border-white/10 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-white font-semibold">Race replay</h3>
                  <p className="text-gray-500 text-xs mt-1">
                    Replay engine connected · Visual playback coming next
                  </p>
                </div>

                <span className="text-red-400 text-sm font-medium">
                  {replay.progress.toFixed(1)}%
                </span>
              </div>

              <input
                type="range"
                min={replay.startTime ?? 0}
                max={replay.endTime ?? 0}
                value={replay.currentTime ?? replay.startTime ?? 0}
                onChange={(e) => replay.seek(Number(e.target.value))}
                className="w-full accent-red-500"
                disabled={!replay.duration}
              />

              <div className="flex items-center gap-3 mt-4">
                <button
                  onClick={replay.togglePlay}
                  className="bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-lg text-sm"
                >
                  {replay.isPlaying ? "Pause" : "Play"}
                </button>

                <button
                  onClick={replay.reset}
                  className="border border-white/10 text-gray-300 hover:text-white px-4 py-2 rounded-lg text-sm"
                >
                  Reset
                </button>

                <select
                  value={replay.playbackSpeed}
                  onChange={(e) =>
                    replay.setPlaybackSpeed(Number(e.target.value))
                  }
                  className="bg-[#0b0c10] border border-white/10 text-white rounded-lg px-3 py-2 text-sm"
                >
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={5}>5x</option>
                  <option value={10}>10x</option>
                </select>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
