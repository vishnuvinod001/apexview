import type { Session } from "../services/openf1";

interface SessionSelectorProps {
  sessions: Session[];
  selectedSessionKey: number | null;
  onSessionChange: (key: number) => void;
  loading: boolean;
}

export default function SessionSelector({
  sessions,
  selectedSessionKey,
  onSessionChange,
  loading,
}: SessionSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-8 py-4">
      {loading ? (
        <p className="text-gray-500 text-sm">Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <p className="text-gray-500 text-sm">No sessions available.</p>
      ) : (
        sessions.map((session) => (
          <button
            key={session.session_key}
            onClick={() => onSessionChange(session.session_key)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedSessionKey === session.session_key
                ? "bg-red-600 text-white"
                : "text-gray-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            {session.session_name}
          </button>
        ))
      )}
    </div>
  );
}