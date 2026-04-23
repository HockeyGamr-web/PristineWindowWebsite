import { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  Lock, LogOut, Sparkles, CalendarCheck2, Mail, RefreshCw, Inbox,
  CalendarClock, TrendingUp, CheckCheck, Settings as SettingsIcon,
  Image as ImageIcon, MessageSquareQuote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import BookingsTable from "@/components/admin/BookingsTable";
import QuotesTable from "@/components/admin/QuotesTable";
import SettingsPanel from "@/components/admin/SettingsPanel";
import GalleryPanel from "@/components/admin/GalleryPanel";
import ReviewsPanel from "@/components/admin/ReviewsPanel";
import { makeAdminApi } from "@/lib/adminApi";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const STORAGE_KEY = "pristine_admin_passcode";

export default function Admin() {
  const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : "";
  const [passcode, setPasscode] = useState(stored || "");
  const [authed, setAuthed] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [stats, setStats] = useState(null);
  const [fetching, setFetching] = useState(false);

  const api = useMemo(() => makeAdminApi(passcode), [passcode]);

  const load = useCallback(async () => {
    setFetching(true);
    try {
      const [b, q, s] = await Promise.all([api.listBookings(), api.listQuotes(), api.stats()]);
      setBookings(b.data);
      setQuotes(q.data);
      setStats(s.data);
    } catch (err) {
      toast.error("Session expired. Please sign in again.");
      handleLogout();
    } finally {
      setFetching(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  useEffect(() => {
    if (passcode) {
      (async () => {
        try {
          await axios.post(`${API}/admin/auth`, { passcode });
          setAuthed(true);
          load();
        } catch {
          localStorage.removeItem(STORAGE_KEY);
          setPasscode("");
          setAuthed(false);
        }
      })();
    }
  }, [passcode, load]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    try {
      await axios.post(`${API}/admin/auth`, { passcode: input.trim() });
      localStorage.setItem(STORAGE_KEY, input.trim());
      setPasscode(input.trim());
      setAuthed(true);
      toast.success("Welcome back.");
    } catch {
      toast.error("Invalid passcode.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPasscode("");
    setInput("");
    setAuthed(false);
    setBookings([]);
    setQuotes([]);
    setStats(null);
  };

  // ---------- Login screen ----------
  if (!authed) {
    return (
      <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-50 via-white to-brand-100 px-6">
        <form
          onSubmit={handleLogin}
          data-testid="admin-login-form"
          className="w-full max-w-md bg-white border border-slate-100 rounded-3xl shadow-xl p-10"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 grid place-items-center shadow-sm">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">Pristine Admin</div>
              <div className="text-xs uppercase tracking-[0.2em] font-semibold text-brand-600">Secure access</div>
            </div>
          </div>
          <Label htmlFor="passcode" className="text-slate-700 font-semibold text-sm">Admin passcode</Label>
          <div className="relative mt-2">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              id="passcode"
              data-testid="admin-passcode-input"
              type="password"
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter passcode"
              className="pl-10 h-12 rounded-xl border-slate-200 focus-visible:ring-brand-400"
            />
          </div>
          <Button type="submit" disabled={loading} data-testid="admin-login-submit" className="mt-6 w-full h-12 rounded-full bg-brand-500 hover:bg-brand-600 font-semibold">
            {loading ? "Checking…" : "Sign in"}
          </Button>
          <a href="/" className="mt-6 block text-center text-sm text-slate-500 hover:text-brand-600">← Back to site</a>
        </form>
      </div>
    );
  }

  // ---------- Dashboard ----------
  const StatCard = ({ label, value, icon: Icon, accent }) => (
    <div className="bg-white border border-slate-100 rounded-3xl p-6">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-[0.22em] font-semibold text-brand-600">{label}</span>
        <div className={`h-8 w-8 rounded-xl grid place-items-center ${accent || "bg-brand-50"}`}>
          <Icon className="h-4 w-4 text-brand-600" />
        </div>
      </div>
      <div className="mt-3 font-heading text-3xl font-black tracking-tight text-slate-900">{value}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-dashboard">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-slate-900 shadow-sm overflow-hidden bg-center bg-no-repeat"
              style={{ backgroundImage: "url('/brand/logo.jpeg')", backgroundSize: "180%", backgroundPosition: "center 38%" }}
            />
            <div>
              <div className="font-heading font-extrabold tracking-tight text-slate-900">Pristine Admin</div>
              <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-brand-600">Dashboard</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={fetching} data-testid="admin-refresh-btn" className="rounded-full">
              <RefreshCw className={`h-4 w-4 mr-2 ${fetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="admin-logout-btn" className="rounded-full text-slate-600">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-12 py-10">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
          <StatCard label="Today" value={stats?.today_bookings ?? "—"} icon={CalendarClock} />
          <StatCard label="This week" value={stats?.this_week_bookings ?? "—"} icon={CalendarCheck2} />
          <StatCard label="Pending" value={stats?.pending_bookings ?? "—"} icon={Inbox} />
          <StatCard label="Completed" value={stats?.completed_bookings ?? "—"} icon={CheckCheck} />
          <StatCard
            label="Quote → book"
            value={stats ? `${stats.conversion_rate}%` : "—"}
            icon={TrendingUp}
          />
        </div>

        <Tabs defaultValue="bookings" className="w-full">
          <TabsList className="bg-white border border-slate-100 rounded-full p-1 h-11">
            <TabsTrigger value="bookings" data-testid="tab-bookings" className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white">
              Bookings ({bookings.length})
            </TabsTrigger>
            <TabsTrigger value="quotes" data-testid="tab-quotes" className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white">
              <Mail className="h-4 w-4 mr-1.5" />
              Quotes ({quotes.length})
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings" className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white">
              <SettingsIcon className="h-4 w-4 mr-1.5" />
              Calendar &amp; slots
            </TabsTrigger>
            <TabsTrigger value="gallery" data-testid="tab-gallery" className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white">
              <ImageIcon className="h-4 w-4 mr-1.5" />
              Gallery
            </TabsTrigger>
            <TabsTrigger value="reviews" data-testid="tab-reviews" className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white">
              <MessageSquareQuote className="h-4 w-4 mr-1.5" />
              Reviews
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bookings" className="mt-6">
            <BookingsTable bookings={bookings} api={api} onChange={load} />
          </TabsContent>

          <TabsContent value="quotes" className="mt-6">
            <QuotesTable quotes={quotes} api={api} onChange={load} />
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <SettingsPanel api={api} />
          </TabsContent>

          <TabsContent value="gallery" className="mt-6">
            <GalleryPanel api={api} />
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            <ReviewsPanel api={api} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
