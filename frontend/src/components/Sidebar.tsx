
import {
  LayoutDashboard,
  Flag,
  Users,
  Map,
  Activity,
  Settings,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onPageChange: (page: string) => void;
}

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Races", icon: Flag },
  { name: "Drivers", icon: Users },
  { name: "Circuits", icon: Map },
  { name: "Telemetry", icon: Activity },
];

export default function Sidebar({
  activePage,
  onPageChange,
}: SidebarProps) {
  return (
    <aside className="w-64 min-h-screen shrink-0 bg-[#101116] border-r border-white/10 flex flex-col">

      <div className="h-20 px-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-9 h-9 bg-red-600 rounded-lg flex items-center justify-center">
          <Flag size={20} className="text-white" />
        </div>

        <div>
          <h1 className="text-white font-bold tracking-widest">
            APEXVIEW
          </h1>
          <p className="text-gray-500 text-[10px] tracking-wider">
            FORMULA 1 ANALYTICS
          </p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        <p className="text-gray-500 text-xs uppercase tracking-widest px-3 mb-4">
          Workspace
        </p>

        {navigation.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.name;

          return (
            <button
              key={item.name}
              onClick={() => onPageChange(item.name)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-red-600/15 text-red-500 border border-red-600/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {item.name}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button
          onClick={() => onPageChange("Settings")}
          className="w-full flex items-center gap-3 px-3 py-3 text-gray-400 hover:text-white text-sm"
        >
          <Settings size={18} />
          Settings
        </button>

        <p className="text-gray-600 text-xs px-3 mt-4">
          APEXVIEW v0.1.0
        </p>
      </div>
    </aside>
  );
}
