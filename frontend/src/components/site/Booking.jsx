import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CalendarIcon, CheckCircle2, Sparkles, ShieldCheck, Clock, MessageSquareQuote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const WEEKDAY_KEYS = [
  "monday", "tuesday", "wednesday", "thursday",
  "friday", "saturday", "sunday",
];

const benefits = [
  { icon: ShieldCheck, text: "Licensed & fully insured — your home is protected" },
  { icon: Clock, text: "On-time crews, 7 days a week, opening at 7 AM" },
  { icon: Sparkles, text: "100% streak-free or we come back — no charge" },
  { icon: CheckCircle2, text: "Inside + outside, screens, tracks, and sills" },
];

const PROPERTY_TYPES = [
  "Single Family Home",
  "Two-Story Home",
  "Townhouse",
  "Condo / Apartment",
  "New Construction",
  "Other",
];

const emptyBookingForm = { name: "", email: "", phone: "", address: "", notes: "" };
const emptyQuoteForm = {
  name: "", email: "", phone: "", address: "",
  property_type: "Single Family Home",
  window_count: "", message: "",
};

export default function Booking() {
  const [mode, setMode] = useState("booking"); // "booking" | "quote"
  const [success, setSuccess] = useState(null); // "booking" | "quote" | null
  const [submitting, setSubmitting] = useState(false);
  const [settings, setSettings] = useState(null);

  // Booking state
  const [date, setDate] = useState();
  const [timeSlot, setTimeSlot] = useState("");
  const [bookingForm, setBookingForm] = useState(emptyBookingForm);

  // Quote state
  const [quoteForm, setQuoteForm] = useState(emptyQuoteForm);

  useEffect(() => {
    axios
      .get(`${API}/settings`)
      .then((r) => setSettings(r.data))
      .catch(() =>
        setSettings({
          time_slots: [
            { value: "Morning", label: "Morning · 7:00 – 10:00 AM" },
            { value: "Midday", label: "Midday · 10:00 AM – 1:00 PM" },
            { value: "Afternoon", label: "Afternoon · 1:00 – 5:00 PM" },
          ],
          weekly_schedule: Object.fromEntries(WEEKDAY_KEYS.map((k) => [k, true])),
          blocked_dates: [],
        })
      );
  }, []);

  // Deep-link support: `?mode=quote#booking` pre-fills the quote tab; optional prefill params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "quote") setMode("quote");
    setQuoteForm((f) => ({
      ...f,
      name: params.get("name") || f.name,
      email: params.get("email") || f.email,
      phone: params.get("phone") || f.phone,
      address: params.get("address") || f.address,
    }));
  }, []);

  // In-page links can dispatch a CustomEvent('booking-mode', { detail: 'quote' | 'booking' })
  useEffect(() => {
    const onMode = (e) => {
      if (e.detail === "booking" || e.detail === "quote") {
        setMode(e.detail);
        setSuccess(null);
      }
    };
    window.addEventListener("booking-mode", onMode);
    return () => window.removeEventListener("booking-mode", onMode);
  }, []);

  const updateBooking = (field) => (e) =>
    setBookingForm((f) => ({ ...f, [field]: e.target.value }));
  const updateQuote = (field) => (e) =>
    setQuoteForm((f) => ({ ...f, [field]: e.target.value }));

  const isDateDisabled = (d) => {
    if (!settings) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (d < today) return true;
    const weekdayKey = WEEKDAY_KEYS[(d.getDay() + 6) % 7];
    if (settings.weekly_schedule && settings.weekly_schedule[weekdayKey] === false) return true;
    const iso = format(d, "yyyy-MM-dd");
    if ((settings.blocked_dates || []).includes(iso)) return true;
    return false;
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    if (!date) return toast.error("Please choose a preferred service date.");
    if (!timeSlot) return toast.error("Please select a time window.");
    if (!bookingForm.name || !bookingForm.email || !bookingForm.phone || !bookingForm.address)
      return toast.error("Please fill out all required fields.");

    setSubmitting(true);
    try {
      await axios.post(`${API}/bookings`, {
        ...bookingForm,
        service_date: format(date, "yyyy-MM-dd"),
        time_slot: timeSlot,
      });
      toast.success("Booking request received! We'll confirm by text or call shortly.");
      setSuccess("booking");
      setBookingForm(emptyBookingForm);
      setDate(undefined);
      setTimeSlot("");
    } catch (err) {
      const msg = err?.response?.data?.detail || "Something went wrong submitting your booking.";
      toast.error(typeof msg === "string" ? msg : "Please check your inputs and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitQuote = async (e) => {
    e.preventDefault();
    if (!quoteForm.name || !quoteForm.email || !quoteForm.phone) {
      return toast.error("Please share your name, email and phone.");
    }
    setSubmitting(true);
    try {
      await axios.post(`${API}/quotes`, quoteForm);
      toast.success("Thanks! We'll send your estimate within a few hours.");
      setSuccess("quote");
      setQuoteForm(emptyQuoteForm);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Couldn't submit your quote. Please call us directly.";
      toast.error(typeof msg === "string" ? msg : "Please check your inputs and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const slots = settings?.time_slots || [];

  const copy =
    mode === "booking"
      ? {
          eyebrow: "Book online",
          title: "Pick a day.",
          subtitle: "We'll handle the rest.",
          lede: "Fill out the form and choose your preferred date. We'll confirm by text or call within a few hours — usually sooner.",
        }
      : {
          eyebrow: "Free quote",
          title: "Not ready to book?",
          subtitle: "Get a free estimate.",
          lede: "Tell us about your home and we'll send a transparent price in a few hours. No date required — no strings attached.",
        };

  return (
    <section
      id="booking"
      data-testid="booking-section"
      className="py-24 md:py-32 bg-gradient-to-b from-white to-brand-50/60"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-28 reveal">
          <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">
            {copy.eyebrow}
          </div>
          <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
            {copy.title}<br />{copy.subtitle}
          </h2>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed">{copy.lede}</p>

          <ul className="mt-10 space-y-5">
            {benefits.map(({ icon: Icon, text }, i) => (
              <li key={i} className="flex items-start gap-4">
                <div className="h-10 w-10 rounded-2xl bg-white border border-brand-100 grid place-items-center shadow-sm flex-shrink-0">
                  <Icon className="h-4 w-4 text-brand-600" />
                </div>
                <span className="text-slate-700 leading-relaxed pt-1">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 reveal">
          <div className="relative">
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-100/40 to-brand-50/0 rounded-3xl blur-2xl" />
            <div className="bg-white border border-slate-100 rounded-3xl p-8 md:p-10 shadow-xl shadow-brand-500/5">
              {/* Mode toggle */}
              <div
                data-testid="booking-mode-tabs"
                className="inline-flex p-1 rounded-full bg-slate-100 mb-8"
              >
                <button
                  type="button"
                  data-testid="mode-booking-tab"
                  onClick={() => { setMode("booking"); setSuccess(null); }}
                  className={`inline-flex items-center gap-2 px-5 h-10 rounded-full text-sm font-semibold transition-all ${
                    mode === "booking" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <CalendarIcon className="h-4 w-4" />
                  Book a date
                </button>
                <button
                  type="button"
                  data-testid="mode-quote-tab"
                  onClick={() => { setMode("quote"); setSuccess(null); }}
                  className={`inline-flex items-center gap-2 px-5 h-10 rounded-full text-sm font-semibold transition-all ${
                    mode === "quote" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <MessageSquareQuote className="h-4 w-4" />
                  Get a free quote
                </button>
              </div>

              {success === mode && (
                <div
                  data-testid="booking-success-banner"
                  className="mb-8 flex items-start gap-3 rounded-2xl bg-brand-50 border border-brand-100 p-4"
                >
                  <CheckCircle2 className="h-5 w-5 text-brand-600 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {success === "booking" ? "Request received!" : "Quote request received!"}
                    </div>
                    <div className="text-sm text-slate-600">
                      {success === "booking"
                        ? "We'll be in touch shortly to confirm your appointment."
                        : "We'll email your estimate within a few hours."}
                    </div>
                  </div>
                </div>
              )}

              {mode === "booking" ? (
                <form onSubmit={submitBooking} data-testid="booking-form" className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FieldInput id="b-name" label="Full name *" value={bookingForm.name} onChange={updateBooking("name")} testId="quote-form-name" placeholder="Jane Doe" required />
                  <FieldInput id="b-email" label="Email *" type="email" value={bookingForm.email} onChange={updateBooking("email")} testId="quote-form-email" placeholder="jane@example.com" required />
                  <FieldInput id="b-phone" label="Phone *" type="tel" value={bookingForm.phone} onChange={updateBooking("phone")} testId="quote-form-phone" placeholder="(505) 555-0123" required />
                  <FieldInput id="b-address" label="Service address *" value={bookingForm.address} onChange={updateBooking("address")} testId="quote-form-address" placeholder="123 Rover Blvd, White Rock, NM" required />

                  <div className="space-y-2">
                    <Label className="text-slate-700 font-semibold text-sm">Preferred date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          data-testid="quote-form-date"
                          className={cn(
                            "w-full h-12 rounded-xl justify-start text-left font-normal border-slate-200 hover:bg-brand-50 hover:text-slate-900",
                            !date && "text-slate-500"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4 text-brand-500" />
                          {date ? format(date, "EEEE, MMM d, yyyy") : "Choose a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 rounded-2xl border-slate-100 shadow-xl" align="start">
                        <Calendar mode="single" selected={date} onSelect={setDate} disabled={isDateDisabled} initialFocus />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-700 font-semibold text-sm">Time window *</Label>
                    <Select value={timeSlot} onValueChange={setTimeSlot}>
                      <SelectTrigger data-testid="quote-form-time" className="h-12 rounded-xl border-slate-200 focus:ring-brand-400">
                        <SelectValue placeholder={slots.length ? "Select a time" : "Loading…"} />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl">
                        {slots.map((s) => (
                          <SelectItem key={s.value} value={s.value} data-testid={`time-option-${s.value.toLowerCase()}`}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="b-notes" className="text-slate-700 font-semibold text-sm">Additional details</Label>
                    <Textarea id="b-notes" data-testid="quote-form-notes" value={bookingForm.notes} onChange={updateBooking("notes")} placeholder="Approx. # of windows, two-story home, hard water stains, gates / pets, etc." rows={4} className="rounded-xl border-slate-200 focus-visible:ring-brand-400 resize-none" />
                  </div>

                  <div className="md:col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 mt-2 border-t border-slate-100">
                    <div className="text-sm text-slate-500">No credit card. No obligation. Just a clean home.</div>
                    <Button type="submit" data-testid="quote-form-submit" disabled={submitting} className="rounded-full bg-brand-500 hover:bg-brand-600 text-white px-8 h-12 font-semibold shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-60 disabled:hover:translate-y-0">
                      {submitting ? "Submitting..." : "Request my booking"}
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={submitQuote} data-testid="quote-only-form" className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FieldInput id="q-name" label="Full name *" value={quoteForm.name} onChange={updateQuote("name")} testId="quoteonly-form-name" placeholder="Jane Doe" required />
                  <FieldInput id="q-email" label="Email *" type="email" value={quoteForm.email} onChange={updateQuote("email")} testId="quoteonly-form-email" placeholder="jane@example.com" required />
                  <FieldInput id="q-phone" label="Phone *" type="tel" value={quoteForm.phone} onChange={updateQuote("phone")} testId="quoteonly-form-phone" placeholder="(505) 555-0123" required />
                  <FieldInput id="q-address" label="Address" value={quoteForm.address} onChange={updateQuote("address")} testId="quoteonly-form-address" placeholder="123 Rover Blvd, White Rock, NM" />

                  <div className="space-y-2">
                    <Label className="text-slate-700 font-semibold text-sm">Property type</Label>
                    <Select value={quoteForm.property_type} onValueChange={(v) => setQuoteForm((f) => ({ ...f, property_type: v }))}>
                      <SelectTrigger data-testid="quoteonly-form-property" className="h-12 rounded-xl border-slate-200 focus:ring-brand-400">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl">
                        {PROPERTY_TYPES.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <FieldInput id="q-windows" label="Approx. # of windows" value={quoteForm.window_count} onChange={updateQuote("window_count")} testId="quoteonly-form-windows" placeholder="e.g. 18" />

                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="q-message" className="text-slate-700 font-semibold text-sm">Anything we should know?</Label>
                    <Textarea id="q-message" data-testid="quoteonly-form-message" value={quoteForm.message} onChange={updateQuote("message")} placeholder="Two-story home, hard water stains, skylights, pets, etc." rows={4} className="rounded-xl border-slate-200 focus-visible:ring-brand-400 resize-none" />
                  </div>

                  <div className="md:col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 mt-2 border-t border-slate-100">
                    <div className="text-sm text-slate-500">Free estimate · typically back within a few hours.</div>
                    <Button type="submit" data-testid="quoteonly-form-submit" disabled={submitting} className="rounded-full bg-brand-500 hover:bg-brand-600 text-white px-8 h-12 font-semibold shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-60 disabled:hover:translate-y-0">
                      {submitting ? "Sending..." : "Request my free quote"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FieldInput({ id, label, value, onChange, testId, placeholder, type = "text", required = false }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-slate-700 font-semibold text-sm">{label}</Label>
      <Input
        id={id}
        data-testid={testId}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
      />
    </div>
  );
}
