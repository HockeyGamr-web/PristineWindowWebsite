import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { Plus, Trash2, Save, Calendar as CalendarLucide, Clock4, CalendarX2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";

const WEEKDAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

export default function SettingsPanel({ api }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slots, setSlots] = useState([]);
  const [weekly, setWeekly] = useState({});
  const [blocked, setBlocked] = useState([]); // array of YYYY-MM-DD
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.getSettings();
      setSlots(r.data.time_slots || []);
      setWeekly(r.data.weekly_schedule || {});
      setBlocked(r.data.blocked_dates || []);
      setGoogleReviewUrl(r.data.google_review_url || "");
    } catch (e) {
      toast.error("Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSlot = () => {
    // Generate a unique placeholder value so the user can save without hitting the unique-values rule
    let i = slots.length + 1;
    const existing = new Set(slots.map((s) => s.value.trim().toLowerCase()));
    let val = `slot-${i}`;
    while (existing.has(val.toLowerCase())) {
      i += 1;
      val = `slot-${i}`;
    }
    setSlots([...slots, { value: val, label: "New time window" }]);
  };
  const updateSlot = (i, field, v) => {
    const next = [...slots];
    next[i] = { ...next[i], [field]: v };
    setSlots(next);
  };
  const removeSlot = (i) => setSlots(slots.filter((_, idx) => idx !== i));

  const toggleBlocked = (day) => {
    const iso = format(day, "yyyy-MM-dd");
    setBlocked((b) => (b.includes(iso) ? b.filter((d) => d !== iso) : [...b, iso].sort()));
  };

  const save = async () => {
    // Validate
    for (const s of slots) {
      if (!s.value.trim() || !s.label.trim()) {
        toast.error("All time slots need a value and label.");
        return;
      }
    }
    const values = slots.map((s) => s.value.trim());
    if (new Set(values).size !== values.length) {
      toast.error("Time slot values must be unique.");
      return;
    }
    setSaving(true);
    try {
      await api.updateSettings({
        time_slots: slots.map((s) => ({ value: s.value.trim(), label: s.label.trim() })),
        weekly_schedule: weekly,
        blocked_dates: blocked,
        google_review_url: googleReviewUrl.trim(),
      });
      toast.success("Settings saved.");
      load();
    } catch (e) {
      const msg = e?.response?.data?.detail || "Failed to save settings.";
      toast.error(typeof msg === "string" ? msg : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500" data-testid="settings-loading">Loading settings…</div>;
  }

  const blockedAsDates = blocked.map((d) => parseISO(d));

  return (
    <div className="space-y-8" data-testid="settings-panel">
      {/* Weekly schedule */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
              <CalendarLucide className="h-4 w-4" /> Weekly schedule
            </div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">Which days are you open?</h3>
            <p className="text-sm text-slate-500 mt-1">Closed days will be disabled on the public booking calendar.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {WEEKDAYS.map(({ key, label }) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-2xl border border-slate-100 px-4 py-3"
            >
              <span className="font-semibold text-slate-800 text-sm">{label}</span>
              <Switch
                data-testid={`weekly-${key}`}
                checked={!!weekly[key]}
                onCheckedChange={(v) => setWeekly({ ...weekly, [key]: v })}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Time slots */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
              <Clock4 className="h-4 w-4" /> Time windows
            </div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">Available booking slots</h3>
            <p className="text-sm text-slate-500 mt-1">Customers pick from these when booking. Value is the internal key; Label is what they see.</p>
          </div>
          <Button type="button" onClick={addSlot} data-testid="add-slot-btn" className="rounded-full bg-brand-500 hover:bg-brand-600 flex-shrink-0">
            <Plus className="h-4 w-4 mr-1.5" />
            Add slot
          </Button>
        </div>
        <div className="space-y-3">
          {slots.length === 0 && (
            <div className="p-8 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl">
              No time slots yet. Add one to let customers book.
            </div>
          )}
          {slots.map((s, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr,2fr,auto] gap-3 items-end" data-testid={`slot-row-${i}`}>
              <div className="space-y-1">
                {i === 0 && <Label className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500">Value</Label>}
                <Input
                  data-testid={`slot-value-${i}`}
                  value={s.value}
                  onChange={(e) => updateSlot(i, "value", e.target.value)}
                  placeholder="Morning"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                {i === 0 && <Label className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500">Label (shown to customer)</Label>}
                <Input
                  data-testid={`slot-label-${i}`}
                  value={s.label}
                  onChange={(e) => updateSlot(i, "label", e.target.value)}
                  placeholder="Morning · 7:00 – 10:00 AM"
                  className="h-11 rounded-xl"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => removeSlot(i)}
                data-testid={`slot-remove-${i}`}
                className="h-11 w-11 rounded-xl border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Blocked dates */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
              <CalendarX2 className="h-4 w-4" /> Blocked dates
            </div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">Days you can't take bookings</h3>
            <p className="text-sm text-slate-500 mt-1">Click dates to toggle. Holidays, PTO, or fully-booked days.</p>
          </div>
        </div>
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="rounded-2xl border border-slate-100 p-2 inline-block bg-slate-50/50">
            <Calendar
              mode="multiple"
              selected={blockedAsDates}
              onDayClick={toggleBlocked}
              data-testid="blocked-calendar"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500 mb-3">
              {blocked.length} date{blocked.length !== 1 ? "s" : ""} blocked
            </div>
            {blocked.length === 0 ? (
              <div className="text-sm text-slate-500">No blocked dates. You're available every open weekday.</div>
            ) : (
              <div className="flex flex-wrap gap-2" data-testid="blocked-list">
                {blocked.map((d) => (
                  <button
                    key={d}
                    onClick={() => setBlocked(blocked.filter((x) => x !== d))}
                    data-testid={`blocked-chip-${d}`}
                    className="group inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-100 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
                  >
                    {format(parseISO(d), "MMM d, yyyy")}
                    <Trash2 className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Google review link */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
          <Star className="h-4 w-4" /> Review requests
        </div>
        <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">
          Your Google review link
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-2xl">
          Paste your Google Business review URL. When a booking is marked <strong>completed</strong>,
          you can send a one-click "Ask for a review" email + SMS to the customer with this link.
          Find yours in Google Business Profile → Get more reviews → Share review form.
        </p>
        <div className="mt-5 max-w-2xl">
          <Label className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500">Review URL</Label>
          <Input
            data-testid="google-review-url"
            value={googleReviewUrl}
            onChange={(e) => setGoogleReviewUrl(e.target.value)}
            placeholder="https://g.page/r/.../review"
            className="mt-2 h-11 rounded-xl"
          />
          {googleReviewUrl && (
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <Star className="h-3 w-3" /> Preview link →
            </a>
          )}
        </div>
      </section>

      {/* Save bar */}
      <div className="sticky bottom-4 z-10">
        <div className="bg-slate-900 text-white rounded-3xl p-5 flex items-center justify-between shadow-2xl shadow-slate-900/20">
          <div className="text-sm">
            <div className="font-semibold">Ready to publish?</div>
            <div className="text-white/60 text-xs">Changes apply to the public booking form immediately.</div>
          </div>
          <Button
            onClick={save}
            disabled={saving}
            data-testid="save-settings-btn"
            className="rounded-full bg-brand-500 hover:bg-brand-400 text-white px-6 h-11 font-semibold"
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}
