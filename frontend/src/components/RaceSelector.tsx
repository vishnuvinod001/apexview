
import { seasons, racesBySeason } from "../data/mockData";

interface RaceSelectorProps {
  selectedSeason: number;
  selectedRace: string;
  onSeasonChange: (season: number) => void;
  onRaceChange: (race: string) => void;
}

export default function RaceSelector({
  selectedSeason,
  selectedRace,
  onSeasonChange,
  onRaceChange,
}: RaceSelectorProps) {
  const races = racesBySeason[selectedSeason] ?? [];

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-xs text-gray-500 uppercase tracking-wider">
          Season
        </label>

        <select
          value={selectedSeason}
          onChange={(e) => onSeasonChange(Number(e.target.value))}
          className="bg-[#14161d] border border-white/10 rounded-lg px-4 py-3 text-white outline-none"
        >
          {seasons.map((season) => (
            <option key={season} value={season}>
              {season}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-gray-500 uppercase tracking-wider">
          Grand Prix
        </label>

        <select
          value={selectedRace}
          onChange={(e) => onRaceChange(e.target.value)}
          className="bg-[#14161d] border border-white/10 rounded-lg px-4 py-3 text-white outline-none min-w-64"
        >
          {races.map((race) => (
            <option key={race} value={race}>
              {race}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
