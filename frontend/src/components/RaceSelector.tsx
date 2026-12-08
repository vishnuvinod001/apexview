import type { Meeting } from "../services/openf1";

interface RaceSelectorProps {
  meetings: Meeting[];
  selectedSeason: number;
  selectedMeetingKey: number | null;
  onSeasonChange: (year: number) => void;
  onMeetingChange: (key: number) => void;
  loading: boolean;
}

const seasons = [2026, 2025, 2024, 2023];

export default function RaceSelector({
  meetings,
  selectedSeason,
  selectedMeetingKey,
  onSeasonChange,
  onMeetingChange,
  loading,
}: RaceSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-xs text-gray-500 uppercase tracking-wider">
          Season
        </label>

        <select
          value={selectedSeason}
          onChange={(e) => onSeasonChange(Number(e.target.value))}
          className="bg-[#14161d] border border-white/10 rounded-lg px-4 py-3 text-white"
        >
          {seasons.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-gray-500 uppercase tracking-wider">
          Grand Prix
        </label>

        <select
          value={selectedMeetingKey ?? ""}
          onChange={(e) => onMeetingChange(Number(e.target.value))}
          disabled={loading || meetings.length === 0}
          className="bg-[#14161d] border border-white/10 rounded-lg px-4 py-3 text-white min-w-64 disabled:opacity-50"
        >
          {meetings.length === 0 && (
            <option value="">No races available</option>
          )}

          {meetings.map((meeting) => (
            <option key={meeting.meeting_key} value={meeting.meeting_key}>
              {meeting.meeting_name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}