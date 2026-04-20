import { Droplets, Sun, Layers, CheckCircle2, ArrowUpRight } from "lucide-react";

const SERVICE_IMG_1 =
  "https://images.pexels.com/photos/634007/pexels-photo-634007.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const SERVICE_IMG_2 =
  "https://images.unsplash.com/photo-1759355787121-eaef014a501d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzF8MHwxfHNlYXJjaHwxfHxjbGVhbiUyMG1vZGVybiUyMGhvdXNlJTIwZXh0ZXJpb3IlMjBicmlnaHQlMjBzdW5saWdodHxlbnwwfHx8fDE3NzY2NjY0MzJ8MA&ixlib=rb-4.1.0&q=85";

const promises = [
  "Inside & outside cleaning",
  "Screens washed & wiped",
  "Tracks vacuumed & detailed",
  "Sills and frames polished",
];

export default function Services() {
  return (
    <section id="services" data-testid="services-section" className="py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="max-w-3xl mb-14 reveal">
          <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">
            Residential specialists
          </div>
          <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
            One service. Done beautifully.
          </h2>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed">
            We focus on homes — so every detail gets attention. From the tallest
            second-story pane to the smallest kitchen screen.
          </p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 reveal" data-testid="services-bento">
          {/* Big feature card */}
          <div className="md:col-span-8 relative rounded-3xl overflow-hidden group bg-slate-100 min-h-[420px]" data-testid="service-card-exterior">
            <img
              src={SERVICE_IMG_2}
              alt="Bright modern home exterior"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-8 md:p-10 text-white">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] font-semibold text-brand-200">
                <Sun className="h-4 w-4" /> Exterior
              </div>
              <h3 className="mt-3 font-heading text-3xl md:text-4xl font-black tracking-tight">
                Exterior windows,<br />sparkling from the street.
              </h3>
              <p className="mt-3 text-white/80 max-w-lg">
                Hand-detailed with pure-water poles and squeegees. Safe for all
                window types, including stucco-surrounded frames.
              </p>
            </div>
          </div>

          {/* Interior card */}
          <div className="md:col-span-4 rounded-3xl bg-white border border-slate-100 p-8 flex flex-col gap-5 hover:shadow-lg transition-shadow" data-testid="service-card-interior">
            <div className="h-12 w-12 rounded-2xl bg-brand-50 grid place-items-center">
              <Droplets className="h-5 w-5 text-brand-600" />
            </div>
            <div>
              <h3 className="font-heading text-2xl font-bold text-slate-900">Interior</h3>
              <p className="mt-2 text-slate-600 leading-relaxed">
                Shoe covers, drop cloths, and zero-streak finish. We treat your home
                like ours.
              </p>
            </div>
            <div className="mt-auto flex items-center gap-2 text-sm font-semibold text-brand-600">
              Streak-free finish <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>

          {/* Screens & tracks */}
          <div className="md:col-span-4 rounded-3xl bg-brand-50 border border-brand-100 p-8 flex flex-col gap-5" data-testid="service-card-screens">
            <div className="h-12 w-12 rounded-2xl bg-white grid place-items-center shadow-sm">
              <Layers className="h-5 w-5 text-brand-600" />
            </div>
            <div>
              <h3 className="font-heading text-2xl font-bold text-slate-900">
                Screens &amp; Tracks
              </h3>
              <p className="mt-2 text-slate-700/80 leading-relaxed">
                Screens hand-washed, tracks vacuumed and wiped. Included on every
                full-home booking.
              </p>
            </div>
            <div className="mt-auto text-sm font-semibold text-brand-700">
              Included free this week ✨
            </div>
          </div>

          {/* Promise list card */}
          <div className="md:col-span-8 rounded-3xl bg-slate-900 text-white p-8 md:p-10 relative overflow-hidden" data-testid="service-card-promise">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
            <div className="relative">
              <div className="text-xs uppercase tracking-[0.25em] font-semibold text-brand-300">
                Every booking includes
              </div>
              <h3 className="mt-3 font-heading text-3xl md:text-4xl font-black tracking-tight">
                The complete pristine package
              </h3>
              <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {promises.map((p) => (
                  <li key={p} className="flex items-center gap-3 text-white/90">
                    <CheckCircle2 className="h-5 w-5 text-brand-300" />
                    <span className="font-medium">{p}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-6 border-t border-white/10">
                <img
                  src={SERVICE_IMG_1}
                  alt="Squeegee on a clean windowpane"
                  className="h-14 w-14 rounded-2xl object-cover"
                />
                <div className="text-sm text-white/70">
                  <span className="font-semibold text-white">Fully insured crews.</span>{" "}
                  Transparent flat-rate pricing — no surprises.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
