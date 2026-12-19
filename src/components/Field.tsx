import { useId } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  area?: boolean;
  max?: number;
}

export function Field({ label, value, onChange, placeholder, area, max = 300 }: Props) {
  const id = useId();
  return (
    <div>
      <label className="f" htmlFor={id}>{label}</label>
      {area ? (
        <textarea id={id} value={value} placeholder={placeholder} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type="text" value={value} placeholder={placeholder} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
