import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { TimerRunner } from "./components/TimerRunner";
import { Toaster } from "./components/Toaster";
import { useHotkeys } from "./hooks/useHotkeys";
import { Checkpoints } from "./views/Checkpoints";
import { Day } from "./views/Day";
import { Log } from "./views/Log";
import { Plan } from "./views/Plan";
import { Playbook } from "./views/Playbook";
import { Resources } from "./views/Resources";
import { Today } from "./views/Today";

export default function App() {
  const { pathname } = useLocation();
  useHotkeys();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return (
    <>
      <Header />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/day/:n" element={<Day />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/log" element={<Log />} />
          <Route path="/checkpoints" element={<Checkpoints />} />
          <Route path="/playbook" element={<Playbook />} />
          <Route path="*" element={<Today />} />
        </Routes>
      </main>
      <TimerRunner />
      <Toaster />
    </>
  );
}
