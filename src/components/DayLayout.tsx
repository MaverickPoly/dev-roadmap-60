import { NotesCard } from "./NotesCard";
import { ResCard } from "./ResCard";
import { TaskCard } from "./TaskCard";
import { TimerCard } from "./TimerCard";

export function DayLayout({ n }: { n: number }) {
  return (
    <div className="grid2">
      <TaskCard n={n} />
      <div className="stack">
        <TimerCard n={n} />
        <NotesCard n={n} />
        <ResCard n={n} />
      </div>
    </div>
  );
}
