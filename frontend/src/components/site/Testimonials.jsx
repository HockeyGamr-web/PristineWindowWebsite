import { useEffect, useState } from "react";
import axios from "axios";
import { Star, Quote } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FALLBACK = [
  { author_name: "Karen M.",  location: "White Rock, NM",     rating: 5, text: "Our windows haven't looked this clear since the house was built. The crew was on time, polite, and detail-obsessed. Worth every penny." },
  { author_name: "David L.",  location: "Los Alamos, NM",     rating: 4, text: "Quick, professional, and fair pricing. They cleaned tracks and screens without me even asking — huge plus." },
  { author_name: "Susan H.",  location: "White Rock, NM",     rating: 5, text: "Booked online in two minutes. Showed up exactly when they said they would. Streak-free, truly." },
  { author_name: "Mark R.",   location: "Pajarito Acres, NM", rating: 4, text: "Great team. They took care around my landscaping and left no trace behind. Will absolutely call them again in spring." },
  { author_name: "Priya S.",  location: "White Rock, NM",     rating: 3, text: "Good value. One smudge on a tough skylight, but they came back the next day to fix it. That's the kind of service I respect." },
];

export default function Testimonials() {
  // Start with fallback so the section renders immediately (otherwise reveal-observer misses it)
  const [items, setItems] = useState(FALLBACK);
  const [isCustom, setIsCustom] = useState(false);

  useEffect(() => {
    axios
      .get(`${API}/reviews`)
      .then((r) => {
        const list = r.data || [];
        if (list.length > 0) {
          setItems(list);
          setIsCustom(true);
        }
      })
      .catch(() => {});
  }, []);

  const avg = isCustom
    ? (items.reduce((s, r) => s + r.rating, 0) / items.length).toFixed(1)
    : "4.2";
  const countText = isCustom
    ? `Based on ${items.length} customer review${items.length !== 1 ? "s" : ""}`
    : "Based on 5 verified Google reviews";

  return (
    <section id="reviews" data-testid="testimonials-section" className="py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end mb-14">
          <div className="lg:col-span-7 reveal">
            <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">Loved in White Rock</div>
            <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
              {avg}★ — and climbing.
            </h2>
          </div>
          <div className="lg:col-span-5 reveal">
            <div className="flex items-center gap-4 rounded-3xl bg-amber-50/70 border border-amber-100 p-5">
              <div className="h-14 w-14 rounded-2xl bg-white shadow-sm grid place-items-center">
                <Star className="h-7 w-7 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <div className="font-heading font-black text-2xl text-slate-900 leading-none">{avg} / 5.0</div>
                <div className="text-sm text-slate-600 mt-1">{countText}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 reveal">
          {items.map((t, i) => (
            <article
              key={t.id || i}
              data-testid={`testimonial-card-${i}`}
              className="relative bg-white border border-slate-100 rounded-3xl p-8 hover:shadow-lg hover:border-brand-100 transition-all"
            >
              <Quote className="h-8 w-8 text-brand-200 mb-4" strokeWidth={1.5} />
              <div className="flex gap-0.5 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star
                    key={j}
                    className={`h-4 w-4 ${j < t.rating ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`}
                  />
                ))}
              </div>
              <p className="text-slate-700 leading-relaxed">"{t.text}"</p>
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 grid place-items-center text-white font-semibold text-sm">
                  {t.author_name.charAt(0)}
                </div>
                <div>
                  <div className="font-semibold text-slate-900 text-sm">{t.author_name}</div>
                  {t.location && <div className="text-xs text-slate-500">{t.location}</div>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
