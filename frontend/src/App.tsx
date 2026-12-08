
import { useState } from "react";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import SessionSelector from "./components/SessionSelector";
import RaceSelector from "./components/RaceSelector";

import { racesBySeason } from "./data/mockData";

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [selectedSeason, setSelectedSeason] = useState(2026);
  const [selectedRace, setSelectedRace] = useState(
    racesBySeason[2026][0]
  );
  const [activeSession, setActiveSession] = useState("Race");

  const handleSeasonChange = (season: number) => {
    setSelectedSeason(season);
    setSelectedRace(racesBySeason[season][0]);
  };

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
            selectedSeason={selectedSeason}
            selectedRace={selectedRace}
            onSeasonChange={handleSeasonChange}
            onRaceChange={setSelectedRace}
          />
        </div>

        <SessionSelector
          activeSession={activeSession}
          onSessionChange={setActiveSession}
        />

        <section className="p-8">

          <div className="mb-8">
            <p className="text-red-500 text-xs font-semibold uppercase tracking-widest mb-2">
              {selectedSeason} Season
            </p>

            <h2 className="text-3xl font-bold text-white">
              {selectedRace}
            </h2>

            <p className="text-gray-400 mt-2">
              {activeSession} · Formula 1
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {[
              { title: "Season", value: selectedSeason },
              { title: "Grand Prix", value: selectedRace },
              { title: "Session", value: activeSession },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-[#14161d] border border-white/10 rounded-xl p-6"
              >
                <p className="text-gray-500 text-sm">
                  {item.title}
                </p>

                <h3 className="text-white text-xl font-semibold mt-3">
                  {item.value}
                </h3>
              </div>
            ))}

          </div>

          <div className="mt-8 bg-[#14161d] border border-white/10 rounded-xl p-8">
            <h3 className="text-white font-semibold text-lg">
              {activePage}
            </h3>

            <p className="text-gray-500 text-sm mt-2">
              {activePage === "Overview"
                ? "Your Formula 1 race analysis workspace."
                : `${activePage} workspace is ready for development.`}
            </p>
          </div>

        </section>
      </main>
    </div>
  );
}

export default App;
