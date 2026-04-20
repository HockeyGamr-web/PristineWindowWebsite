import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CalendarIcon,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TIME_SLOTS = [
  { value: "Morning", label: "Morning · 7:00 – 10:00 AM" },
  { value: "Midday", label: "Midday · 10:00 AM – 1:00 PM" },
  { value: "Afternoon", label: "Afternoon · 1:00 – 5:00 PM" },
];

const benefits = [
  { icon: ShieldCheck, text: "Licensed & fully insured — your home is protected" },
  { icon: Clock, text: "On-time crews, 7 days a week, opening at 7 AM" },
  { icon: Sparkles, text: "100% streak-free or we come back — no charge" },
  { icon: CheckCircle2, text: "Inside + outside, screens, tracks, and sills" },
];

export default function Booking() {
  const [date, setDate] = useState();
  const [timeSlot, setTimeSlot] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!date) {
      toast.error("Please choose a preferred service date.");
      return;
    }
    if (!timeSlot) {
      toast.error("Please select a time window.");
      return;
    }
    if (!form.name || !form.email || !form.phone || !form.address) {
      toast.error("Please fill out all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        service_date: format(date, "yyyy-MM-dd"),
        time_slot: timeSlot,
      };
      await axios.post(`${API}/bookings`, payload);
      toast.success("Booking request received! We'll confirm by text or call shortly.");
      setSuccess(true);
      setForm({ name: "", email: "", phone: "", address: "", notes: "" });
      setDate(undefined);
      setTimeSlot("");
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        "Something went wrong submitting your booking. Please call us directly.";
      toast.error(typeof msg === "string" ? msg : "Please check your inputs and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="booking"
      data-testid="booking-section"
      className="py-24 md:py-32 bg-gradient-to-b from-white to-brand-50/60"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left — benefits */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 reveal">
          <div className="text-sm uppercase tracking-[0.2em] font-semibold text-brand-600">
            Book online
          </div>
          <h2 className="mt-3 font-heading text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900">
            Pick a day.<br />We'll handle the rest.
          </h2>
          <p className="mt-5 text-lg text-slate-600 leading-relaxed">
            Fill out the form and choose your preferred date. We'll confirm by text
            or call within a few hours — usually sooner.
          </p>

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

        {/* Right — form */}
        <div className="lg:col-span-7 reveal">
          <div className="relative">
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-100/40 to-brand-50/0 rounded-3xl blur-2xl" />
            <form
              onSubmit={handleSubmit}
              data-testid="booking-form"
              className="bg-white border border-slate-100 rounded-3xl p-8 md:p-10 shadow-xl shadow-brand-500/5"
            >
              {success && (
                <div
                  data-testid="booking-success-banner"
                  className="mb-8 flex items-start gap-3 rounded-2xl bg-brand-50 border border-brand-100 p-4"
                >
                  <CheckCircle2 className="h-5 w-5 text-brand-600 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900">Request received!</div>
                    <div className="text-sm text-slate-600">
                      We'll be in touch shortly to confirm your appointment.
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-slate-700 font-semibold text-sm">
                    Full name *
                  </Label>
                  <Input
                    id="name"
                    data-testid="quote-form-name"
                    value={form.name}
                    onChange={update("name")}
                    placeholder="Jane Doe"
                    required
                    className="h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-700 font-semibold text-sm">
                    Email *
                  </Label>
                  <Input
                    id="email"
                    data-testid="quote-form-email"
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    placeholder="jane@example.com"
                    required
                    className="h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-slate-700 font-semibold text-sm">
                    Phone *
                  </Label>
                  <Input
                    id="phone"
                    data-testid="quote-form-phone"
                    type="tel"
                    value={form.phone}
                    onChange={update("phone")}
                    placeholder="(505) 555-0123"
                    required
                    className="h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-slate-700 font-semibold text-sm">
                    Service address *
                  </Label>
                  <Input
                    id="address"
                    data-testid="quote-form-address"
                    value={form.address}
                    onChange={update("address")}
                    placeholder="123 Rover Blvd, White Rock, NM"
                    required
                    className="h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">
                    Preferred date *
                  </Label>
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
                    <PopoverContent
                      className="w-auto p-0 rounded-2xl border-slate-100 shadow-xl"
                      align="start"
                      data-testid="quote-form-date-popover"
                    >
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        disabled={(d) =>
                          d < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">
                    Time window *
                  </Label>
                  <Select value={timeSlot} onValueChange={setTimeSlot}>
                    <SelectTrigger
                      data-testid="quote-form-time"
                      className="h-12 rounded-xl border-slate-200 focus:ring-brand-400"
                    >
                      <SelectValue placeholder="Select a time" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      {TIME_SLOTS.map((s) => (
                        <SelectItem
                          key={s.value}
                          value={s.value}
                          data-testid={`time-option-${s.value.toLowerCase()}`}
                        >
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="notes" className="text-slate-700 font-semibold text-sm">
                    Additional details
                  </Label>
                  <Textarea
                    id="notes"
                    data-testid="quote-form-notes"
                    value={form.notes}
                    onChange={update("notes")}
                    placeholder="Approx. # of windows, two-story home, hard water stains, gates / pets, etc."
                    rows={4}
                    className="rounded-xl border-slate-200 focus-visible:ring-brand-400 resize-none"
                  />
                </div>
              </div>

              <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 border-t border-slate-100">
                <div className="text-sm text-slate-500">
                  No credit card. No obligation. Just a clean home.
                </div>
                <Button
                  type="submit"
                  data-testid="quote-form-submit"
                  disabled={submitting}
                  className="rounded-full bg-brand-500 hover:bg-brand-600 text-white px-8 h-12 font-semibold shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {submitting ? "Submitting..." : "Request my booking"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
