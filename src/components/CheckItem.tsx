import { useId } from "react";
import { setCheck } from "../lib/actions";
import { useAppState } from "../lib/store";
import { Rich } from "./ui";

type MapName = "setup" | "gates" | "flag";

/** A dated checkbox backed by one of the checklist maps in the store. */
export function CheckItem({ map, k, text }: { map: MapName; k: string; text: string }) {
  const s = useAppState();
  const id = useId();
  return (
    <label className="task" htmlFor={id} style={{ ["--gc" as string]: "var(--accent)" }}>
      <input id={id} type="checkbox" checked={!!s[map][k]} onChange={(e) => setCheck(map, k, e.target.checked)} />
      <span className="t"><Rich text={text} /></span>
    </label>
  );
}
