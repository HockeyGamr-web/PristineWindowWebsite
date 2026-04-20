import { MapPin, Clock, Home, Sparkles } from "lucide-react";

const items = [
  { icon: MapPin, label: "Serves White Rock, NM & nearby" },
  { icon: Clock, label: "Opens 7 AM · 7 days a week" },
  { icon: Home, label: "Residential specialists" },
  { icon: Sparkles, label: "100% streak-free guarantee" },
];

export default function TrustBar() {
  return (
    <section
      data-testid="trust-bar"
      className="border-y border-slate-100 bg-brand-50/40"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-6 grid grid-cols-2 md:grid-cols-4 gap-5">
        {items.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-white border border-brand-100 grid place-items-center shadow-sm">
              <Icon className="h-4 w-4 text-brand-600" />
            </div>
            <span className="text-sm font-semibold text-slate-700 leading-tight">
              {label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
