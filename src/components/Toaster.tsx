import { useToasts } from "../lib/toast";

export function Toaster() {
  const items = useToasts();
  return (
    <>
      {items.map((t) => <div key={t.id} className="toast" role="status">{t.msg}</div>)}
    </>
  );
}
