import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Lock,
  LogOut,
  Sparkles,
  CalendarCheck2,
  Mail,
  Phone,
  MapPin,
  RefreshCw,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const STORAGE_KEY = "pristine_admin_passcode";

export default function Admin() {
  const stored =
    typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : "";
  const [passcode, setPasscode] = useState(stored || "");
  const [authed, setAuthed] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [stats, setStats] = useState(null);
  const [fetching, setFetching] = useState(false);

  const load = useCallback(
    async (code) => {
      setFetching(true);
      try {
        const headers = { "X-Admin-Passcode": code };
        const [b, q, s] = await Promise.all([
          axios.get(`${API}/admin/bookings`, { headers }),
          axios.get(`${API}/admin/quotes`, { headers }),
          axios.get(`${API}/admin/stats`, { headers }),
        ]);
        setBookings(b.data);
        setQuotes(q.data);
        setStats(s.data);
      } catch (err) {
        toast.error("Session expired. Please sign in again.");
        handleLogout();
      } finally {
        setFetching(false);
      }
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (passcode) {
      // Verify passcode by trying to fetch
      (async () => {
        try {
          await axios.post(`${API}/admin/auth`, { passcode });
          setAuthed(true);
          load(passcode);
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
      load(input.trim());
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

  const fmtDate = (iso) => {
    if (!iso) return "—";
    try {
      return format(new Date(iso), "MMM d, yyyy · h:mm a");
    } catch {
      return iso;
    }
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
              <div className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">
                Pristine Admin
              </div>
              <div className="text-xs uppercase tracking-[0.2em] font-semibold text-brand-600">
                Secure access
              </div>
            </div>
          </div>
          <Label htmlFor="passcode" className="text-slate-700 font-semibold text-sm">
            Admin passcode
          </Label>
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
          <Button
            type="submit"
            disabled={loading}
            data-testid="admin-login-submit"
            className="mt-6 w-full h-12 rounded-full bg-brand-500 hover:bg-brand-600 font-semibold"
          >
            {loading ? "Checking…" : "Sign in"}
          </Button>
          <a
            href="/"
            className="mt-6 block text-center text-sm text-slate-500 hover:text-brand-600"
          >
            ← Back to site
          </a>
        </form>
      </div>
    );
  }

  // ---------- Dashboard ----------
  const StatCard = ({ label, value, icon: Icon }) => (
    <div className="bg-white border border-slate-100 rounded-3xl p-6">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-[0.22em] font-semibold text-brand-600">
          {label}
        </span>
        <Icon className="h-4 w-4 text-brand-500" />
      </div>
      <div className="mt-3 font-heading text-4xl font-black tracking-tight text-slate-900">
        {value}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-dashboard">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 md:px-12 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 grid place-items-center shadow-sm">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-heading font-extrabold tracking-tight text-slate-900">
                Pristine Admin
              </div>
              <div className="text-[11px] uppercase tracking-[0.22em] font-semibold text-brand-600">
                Dashboard
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => load(passcode)}
              disabled={fetching}
              data-testid="admin-refresh-btn"
              className="rounded-full"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${fetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              data-testid="admin-logout-btn"
              className="rounded-full text-slate-600"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-12 py-10">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <StatCard
            label="Total bookings"
            value={stats?.bookings ?? "—"}
            icon={CalendarCheck2}
          />
          <StatCard
            label="Pending bookings"
            value={stats?.pending_bookings ?? "—"}
            icon={Inbox}
          />
          <StatCard
            label="Quote requests"
            value={stats?.quotes ?? "—"}
            icon={Mail}
          />
        </div>

        <Tabs defaultValue="bookings" className="w-full">
          <TabsList className="bg-white border border-slate-100 rounded-full p-1 h-11">
            <TabsTrigger
              value="bookings"
              data-testid="tab-bookings"
              className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white"
            >
              Bookings ({bookings.length})
            </TabsTrigger>
            <TabsTrigger
              value="quotes"
              data-testid="tab-quotes"
              className="rounded-full px-5 data-[state=active]:bg-brand-500 data-[state=active]:text-white"
            >
              Quotes ({quotes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bookings" className="mt-6">
            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden">
              {bookings.length === 0 ? (
                <div className="p-12 text-center text-slate-500" data-testid="bookings-empty">
                  No bookings yet.
                </div>
              ) : (
                <Table data-testid="bookings-table">
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Customer</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Service date</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((b) => (
                      <TableRow key={b.id} data-testid={`booking-row-${b.id}`}>
                        <TableCell>
                          <div className="font-semibold text-slate-900">{b.name}</div>
                          {b.notes && (
                            <div className="text-xs text-slate-500 mt-1 max-w-xs truncate">
                              {b.notes}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm text-slate-700">
                            <Mail className="h-3 w-3 text-brand-500" />
                            {b.email}
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-slate-700 mt-1">
                            <Phone className="h-3 w-3 text-brand-500" />
                            {b.phone}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-slate-900">
                            {b.service_date}
                          </div>
                          <div className="text-xs text-slate-500">{b.time_slot}</div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="flex items-start gap-1.5 text-sm text-slate-700">
                            <MapPin className="h-3 w-3 mt-0.5 text-brand-500 flex-shrink-0" />
                            <span className="truncate">{b.address}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              b.status === "pending"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-brand-200 bg-brand-50 text-brand-700"
                            }
                          >
                            {b.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {fmtDate(b.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          <TabsContent value="quotes" className="mt-6">
            <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden">
              {quotes.length === 0 ? (
                <div className="p-12 text-center text-slate-500" data-testid="quotes-empty">
                  No quote requests yet.
                </div>
              ) : (
                <Table data-testid="quotes-table">
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Customer</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotes.map((q) => (
                      <TableRow key={q.id} data-testid={`quote-row-${q.id}`}>
                        <TableCell className="font-semibold text-slate-900">
                          {q.name}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-slate-700">{q.email}</div>
                          <div className="text-sm text-slate-500">{q.phone}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-slate-700">
                            {q.property_type}
                          </div>
                          {q.window_count && (
                            <div className="text-xs text-slate-500">
                              {q.window_count} windows
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="max-w-md text-sm text-slate-700">
                          {q.message || "—"}
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {fmtDate(q.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
