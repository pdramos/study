import { Sparkles } from "lucide-react";

export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <Sparkles size={18} strokeWidth={2.6} />
      </div>
      <span>
        Study<b>AI</b>
      </span>
    </div>
  );
}
