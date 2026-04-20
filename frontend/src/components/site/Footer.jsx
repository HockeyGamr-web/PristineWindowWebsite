import { Phone, Mail, MapPin, Sparkles, Clock } from "lucide-react";

export default function Footer() {
  return (
    <footer
      data-testid="site-footer"
      className="bg-slate-900 text-white relative overflow-hidden"
    >
      <div className="absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-brand-400/10 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 py-20 md:py-28 relative">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8">
          <div className="md:col-span-6">
            <div className="mb-8">
              <div className="h-32 w-32 md:h-36 md:w-36 rounded-3xl overflow-hidden ring-1 ring-white/10 bg-black shadow-lg">
                <img
                  src="/brand/logo.jpeg"
                  alt="Pristine Window Cleaning logo"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <h2 className="font-heading text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter leading-[1.05]">
              Let's make your<br />windows <span className="text-brand-300">pristine.</span>
            </h2>
            <p className="mt-6 text-white/70 max-w-md text-lg leading-relaxed">
              Serving White Rock, Los Alamos, and nearby New Mexico communities
              seven days a week.
            </p>
            <a
              href="#booking"
              data-testid="footer-booking-link"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand-500 hover:bg-brand-400 text-white px-8 h-14 font-semibold transition-all hover:-translate-y-0.5"
            >
              <Sparkles className="h-4 w-4" />
              Book a cleaning
            </a>
          </div>

          <div className="md:col-span-3 md:col-start-8">
            <div className="text-xs uppercase tracking-[0.25em] font-semibold text-brand-300">
              Contact
            </div>
            <ul className="mt-5 space-y-4 text-white/80" data-testid="footer-contact">
              <li className="flex items-start gap-3">
                <Phone className="h-4 w-4 mt-1 text-brand-300" />
                <a href="tel:+15054122300" className="hover:text-white transition-colors">
                  (505) 412-2300
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="h-4 w-4 mt-1 text-brand-300" />
                <a
                  href="mailto:hello@pristinewindowsnm.com"
                  className="hover:text-white transition-colors break-all"
                >
                  hello@pristinewindowsnm.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-1 text-brand-300" />
                <span>White Rock, NM &amp; nearby</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="h-4 w-4 mt-1 text-brand-300" />
                <span>Opens 7 AM · 7 days</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <div className="text-xs uppercase tracking-[0.25em] font-semibold text-brand-300">
              Explore
            </div>
            <ul className="mt-5 space-y-3 text-white/80">
              <li><a href="#services" className="hover:text-white">Services</a></li>
              <li><a href="#booking" className="hover:text-white">Book online</a></li>
              <li><a href="#gallery" className="hover:text-white">Gallery</a></li>
              <li><a href="#reviews" className="hover:text-white">Reviews</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-white/50">
          <div>© {new Date().getFullYear()} Pristine Window Cleaning LLC. All rights reserved.</div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-brand-300" />
            <span>Crafted with a streak-free finish.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
