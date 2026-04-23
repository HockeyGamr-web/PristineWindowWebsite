import { Button } from "@/components/ui/button";
import { Star, ArrowRight, Phone, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const HERO_IMG =
  "https://images.unsplash.com/photo-1771371097061-3befd4b71b59?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTJ8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBicmlnaHQlMjBsaXZpbmclMjByb29tJTIwbGFyZ2UlMjB3aW5kb3dzfGVufDB8fHx8MTc3NjY2NjQ0Mnww&ixlib=rb-4.1.0&q=85";

export default function Hero() {
  const [rating, setRating] = useState({ avg: "4.2", source: "on Google" });

  useEffect(() => {
    axios
      .get(`${API}/reviews`)
      .then((r) => {
        const list = r.data || [];
        if (list.length > 0) {
          const avg = (list.reduce((s, x) => s + x.rating, 0) / list.length).toFixed(1);
          setRating({ avg, source: `from ${list.length} customer review${list.length !== 1 ? "s" : ""}` });
        }
      })
      .catch(() => {});
  }, []);

  const avgNum = parseFloat(rating.avg) || 4.2;
  const fullStars = Math.round(avgNum);

  return (
    <section
      data-testid="hero-section"
      className="relative overflow-hidden hero-texture"
    >
      {/* Background image with gradient mask */}
      <div className="absolute inset-0 -z-10">
        <img
          src={HERO_IMG}
          alt="Bright modern living room with large clean windows"
          className="w-full h-full object-cover object-center"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/20" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white" />
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-12 pt-20 pb-28 md:pt-28 md:pb-40 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col gap-8 reveal">
          {/* Rating badge */}
          <div
            className="inline-flex items-center gap-2 self-start rounded-full bg-white/80 backdrop-blur-md border border-white px-4 py-2 shadow-sm"
            data-testid="hero-rating-badge"
          >
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < fullStars ? "fill-amber-400 text-amber-400" : "fill-amber-200 text-amber-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-semibold text-slate-800">{rating.avg} {rating.source.startsWith("on") ? rating.source : ""}</span>
            {!rating.source.startsWith("on") && (
              <span className="text-sm text-slate-500">· {rating.source}</span>
            )}
            <span className="text-sm text-slate-500">· White Rock, NM</span>
          </div>

          <h1
            className="font-heading text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter text-slate-900 leading-[1.02]"
            data-testid="hero-headline"
          >
            Crystal clear views
            <span className="block text-brand-500">for your home.</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-600 max-w-xl leading-relaxed">
            Streak-free residential window cleaning in White Rock and nearby areas.
            Book online in under a minute — inside, outside, screens &amp; tracks.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Button
              asChild
              data-testid="hero-cta-button"
              className="rounded-full bg-brand-500 hover:bg-brand-600 text-white px-8 h-14 text-base font-semibold shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all"
            >
              <a href="#booking" className="inline-flex items-center gap-2">
                Book a cleaning
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              data-testid="hero-phone-link"
              className="rounded-full bg-white border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-slate-800 px-8 h-14 text-base font-semibold"
            >
              <a href="tel:+15054122300" className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-500" />
                (505) 412-2300
              </a>
            </Button>
          </div>

          {/* Quote escape hatch */}
          <a
            href="#booking"
            data-testid="hero-quote-link"
            onClick={(e) => {
              e.preventDefault();
              document.querySelector("#booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent("booking-mode", { detail: "quote" }));
              }, 50);
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 self-start"
          >
            Not ready yet? Get a free quote
            <ArrowRight className="h-3.5 w-3.5" />
          </a>

          {/* Quick trust row */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-4 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              <span className="font-medium">Licensed &amp; Insured</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              <span className="font-medium">Streak-free guarantee</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              <span className="font-medium">Opens 7 AM · 7 days</span>
            </div>
          </div>
        </div>

        {/* Floating glass card */}
        <div className="lg:col-span-5 hidden lg:flex items-end">
          <div className="glass rounded-3xl p-8 w-full shadow-xl animate-float">
            <div className="text-xs uppercase tracking-[0.25em] font-semibold text-brand-600">
              This week
            </div>
            <div className="mt-2 font-heading text-3xl font-black text-slate-900 tracking-tight">
              Free screen cleaning
            </div>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Book a full residential exterior + interior package and we'll clean every
              screen on your home — on the house.
            </p>
            <a
              href="#booking"
              data-testid="hero-promo-link"
              className="mt-6 inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-700 transition-colors"
            >
              Claim this week's offer
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
