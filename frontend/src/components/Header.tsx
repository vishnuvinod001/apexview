
import { Search, Bell } from "lucide-react";

export default function Header() {
  return (
    <header className="h-20 border-b border-white/10 flex items-center justify-between px-8 bg-[#0b0c10]">

      <div>
        <h2 className="text-white text-xl font-semibold">
          Race Overview
        </h2>
        <p className="text-gray-500 text-xs mt-1">
          Explore Formula 1 sessions and telemetry
        </p>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 text-gray-400 hover:text-white">
          <Search size={19} />
        </button>

        <button className="p-2 text-gray-400 hover:text-white">
          <Bell size={19} />
        </button>

        <div className="h-9 w-9 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm">
          AV
        </div>
      </div>
    </header>
  );
}
