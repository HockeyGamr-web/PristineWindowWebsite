import { useEffect, useState } from "react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FALLBACK = [
  { url: "/gallery/sunset-clean-01.jpeg",      label: "Pristine finish · White Rock, NM", span: "md:col-span-6 md:row-span-2" },
  { url: "/gallery/sunset-clean-02.jpeg",      label: "After",                              span: "md:col-span-3" },
  { url: "/gallery/in-progress-interior.jpeg", label: "In progress",                        span: "md:col-span-3" },
  { url: "/gallery/water-fed-pole.jpeg",       label: "Pure-water pole",                    span: "md:col-span-3" },
  { url: "/gallery/sunset-clean-01.jpeg",      label: "Streak-free",                        span: "md:col-span-3" },
];

const SPANS = [
  "md:col-span-6 md:row-span-2",
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
];

export default function Gallery() {
  // Start with fallback so the section always renders (fixes reveal-observer missing the elements)
  const [items, setItems] = useState(
    FALLBACK.map((f) => ({ url: f.url, alt: f.label, label: f.label, span: f.span }))
  );

  useEffect(() => {
    axios
      .get(`${API}/gallery`)
      .then((r) => {
        const list = r.data || [];
        if (list.length > 0) {
          setItems(
            list.map((img, i) => ({
              url: img.data_url,
              alt: img.caption || `Pristine Window Cleaning photo ${i + 1}`,
              label: img.label || img.caption || "",
              span: SPANS[i % SPANS.length],
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section id="gallery" data-testid="gallery-section" className="py-24 md:py-32 bg-brand-50/50">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 reveal">
          <div>
            <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">
              Our work
            </div>
            <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
              Real homes. Real shine.
            </h2>
          </div>
          <p className="md:max-w-sm text-slate-600 leading-relaxed">
            Every window we touch is hand-finished. Here's a glimpse of our recent work around White Rock and Los Alamos.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-12 md:auto-rows-[220px] gap-4 reveal">
          {items.map((img, i) => (
            <div
              key={i}
              data-testid={`gallery-image-${i}`}
              className={`relative overflow-hidden rounded-3xl group bg-slate-100 ${img.span}`}
            >
              <img
                src={img.url}
                alt={img.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/0 to-transparent" />
              {img.label && (
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                    {img.label}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
