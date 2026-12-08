
import { sessions } from "../data/mockData";

interface SessionSelectorProps {
  activeSession: string;
  onSessionChange: (session: string) => void;
}

export default function SessionSelector({
  activeSession,
  onSessionChange,
}: SessionSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-8 py-4">
      {sessions.map((session) => (
        <button
          key={session}
          onClick={() => onSessionChange(session)}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeSession === session
              ? "bg-red-600 text-white"
              : "text-gray-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          {session}
        </button>
      ))}
    </div>
  );
}
