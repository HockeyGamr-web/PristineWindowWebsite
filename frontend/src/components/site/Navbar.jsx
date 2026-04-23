import { useEffect, useState } from "react";
import { Phone, Menu, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const navLinks = [
  { label: "Services", href: "#services" },
  { label: "Book Now", href: "#booking", mode: "booking" },
  { label: "Get a Quote", href: "#booking", mode: "quote" },
  { label: "Gallery", href: "#gallery" },
  { label: "Reviews", href: "#reviews" },
];

const handleNavClick = (e, link) => {
  if (link.mode) {
    e.preventDefault();
    document.querySelector("#booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Let the scroll begin before we swap modes so the user sees the transition
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("booking-mode", { detail: link.mode }));
    }, 50);
  }
};

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-testid="site-navbar"
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? "glass shadow-sm" : "bg-white/60 backdrop-blur-md"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
        <a href="#" className="flex items-center gap-3 group" data-testid="brand-logo">
          <div
            className="h-11 w-11 rounded-2xl bg-slate-900 shadow-sm group-hover:scale-105 transition-transform ring-1 ring-slate-900/10 bg-center bg-no-repeat"
            style={{
              backgroundImage: "url('/brand/logo.jpeg')",
              backgroundSize: "180%",
              backgroundPosition: "center 38%",
            }}
            aria-label="Pristine Window Cleaning logo"
          />
          <div className="leading-tight">
            <div className="font-heading font-extrabold text-slate-900 text-lg tracking-tight">
              Pristine
            </div>
            <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-brand-600 -mt-0.5">
              Window Cleaning
            </div>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-9">
          {navLinks.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={(e) => handleNavClick(e, l)}
              data-testid={`nav-link-${l.label.toLowerCase().replace(/ /g, "-")}`}
              className="text-sm font-semibold text-slate-700 hover:text-brand-600 transition-colors relative after:absolute after:bottom-[-6px] after:left-0 after:h-[2px] after:w-0 after:bg-brand-500 hover:after:w-full after:transition-all"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <a
            href="tel:+15054122300"
            data-testid="navbar-phone-link"
            className="flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-brand-600 transition-colors"
          >
            <Phone className="h-4 w-4 text-brand-500" />
            (505) 412-2300
          </a>
          <Button
            asChild
            data-testid="navbar-book-btn"
            className="rounded-full bg-brand-500 hover:bg-brand-600 text-white px-6 h-11 font-semibold shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all"
          >
            <a href="#booking">Book Now</a>
          </Button>
        </div>

        <button
          className="md:hidden p-2 rounded-xl hover:bg-slate-100 transition"
          onClick={() => setOpen(!open)}
          data-testid="mobile-menu-toggle"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white/95 backdrop-blur-lg">
          <div className="px-6 py-6 flex flex-col gap-4">
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="text-base font-semibold text-slate-800"
                onClick={(e) => {
                  handleNavClick(e, l);
                  setOpen(false);
                }}
              >
                {l.label}
              </a>
            ))}
            <a
              href="tel:+15054122300"
              className="flex items-center gap-2 text-base font-semibold text-brand-600"
            >
              <Phone className="h-4 w-4" />
              (505) 412-2300
            </a>
            <Button
              asChild
              className="rounded-full bg-brand-500 hover:bg-brand-600 text-white"
            >
              <a href="#booking" onClick={() => setOpen(false)}>
                Book Now
              </a>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
