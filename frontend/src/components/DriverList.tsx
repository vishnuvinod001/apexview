
import { useState } from "react";
import type { Driver } from "../services/openf1";

interface DriverCardProps {
  driver: Driver;
}

function DriverCard({ driver }: DriverCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="flex items-center gap-4 bg-[#14161d] border border-white/10 rounded-xl p-4">
      <div
        className="w-1 h-12 rounded-full"
        style={{
          backgroundColor: `#${driver.team_colour || "666666"}`,
        }}
      />

      {driver.headshot_url && !imageFailed ? (
        <img
          src={driver.headshot_url}
          alt={driver.full_name}
          onError={() => setImageFailed(true)}
          className="w-12 h-12 rounded-full object-cover bg-white/5"
        />
      ) : (
        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-gray-400 font-bold">
          {driver.name_acronym}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-white font-semibold truncate">
            {driver.full_name}
          </h3>
          <span className="text-gray-400 font-bold">
            {driver.driver_number}
          </span>
        </div>

        <p className="text-gray-500 text-sm truncate">
          {driver.team_name}
        </p>
      </div>
    </div>
  );
}

interface DriverListProps {
  drivers: Driver[];
  loading: boolean;
}

export default function DriverList({ drivers, loading }: DriverListProps) {
  if (loading) {
    return <p className="text-gray-500">Loading drivers...</p>;
  }

  if (drivers.length === 0) {
    return <p className="text-gray-500">No driver data available.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {drivers.map((driver) => (
        <DriverCard key={driver.driver_number} driver={driver} />
      ))}
    </div>
  );
}
