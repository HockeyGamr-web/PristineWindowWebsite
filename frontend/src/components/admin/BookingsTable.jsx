import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Mail, Phone, MapPin, Calendar as CalendarLucide, Clock, Trash2, Save, Send, X, Star, CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BOOKING_STATUS_META } from "@/lib/adminApi";

const STATUS_ORDER = ["pending", "confirmed", "completed", "cancelled", "no_show"];

const fmtDate = (v) => {
  if (!v) return "—";
  try { return format(new Date(v), "MMM d, yyyy · h:mm a"); } catch { return String(v); }
};

export default function BookingsTable({ bookings, api, onChange }) {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState({ status: "", admin_notes: "", notify_customer: true, cancellation_reason: "" });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    if (selected) {
      setDraft({
        status: selected.status,
        admin_notes: selected.admin_notes || "",
        notify_customer: true,
        cancellation_reason: "",
      });
    }
  }, [selected]);

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  const quickStatusChange = async (b, newStatus) => {
    if (b.status === newStatus) return;
    try {
      await api.updateBooking(b.id, { status: newStatus, notify_customer: newStatus === "confirmed" });
      toast.success(`Booking marked ${BOOKING_STATUS_META[newStatus].label.toLowerCase()}.`);
      onChange();
    } catch (e) {
      toast.error("Could not update booking.");
    }
  };

  const saveDetail = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const payload = {
        status: draft.status,
        admin_notes: draft.admin_notes,
        notify_customer: draft.notify_customer,
        cancellation_reason: draft.cancellation_reason || null,
      };
      await api.updateBooking(selected.id, payload);
      toast.success("Booking updated.");
      setSelected(null);
      onChange();
    } catch (e) {
      toast.error("Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteBooking(confirmDelete.id);
      toast.success("Booking deleted.");
      setConfirmDelete(null);
      setSelected(null);
      onChange();
    } catch (e) {
      toast.error("Delete failed.");
    }
  };

  const [requestingReview, setRequestingReview] = useState(false);
  const requestReview = async () => {
    if (!selected) return;
    setRequestingReview(true);
    try {
      await api.requestReview(selected.id);
      toast.success("Review request sent to the customer.");
      onChange();
      setSelected((curr) => (curr ? { ...curr, review_requested_at: new Date().toISOString() } : curr));
    } catch (err) {
      const msg = err?.response?.data?.detail || "Could not send review request.";
      toast.error(typeof msg === "string" ? msg : "Could not send review request.");
    } finally {
      setRequestingReview(false);
    }
  };

  const [completingAndAsking, setCompletingAndAsking] = useState(false);
  const completeAndAskForReview = async () => {
    if (!selected) return;
    setCompletingAndAsking(true);
    try {
      await api.updateBooking(selected.id, {
        status: "completed",
        admin_notes: draft.admin_notes,
        notify_customer: false,
      });
      try {
        await api.requestReview(selected.id);
        toast.success("Marked completed and review request sent.");
        setSelected(null);
      } catch (err) {
        const msg = err?.response?.data?.detail || "Couldn't send review request.";
        toast.warning(`Marked completed, but the review request failed: ${msg}`);
        // Leave the sheet open so the user can address the issue
      }
      onChange();
    } catch (err) {
      const msg = err?.response?.data?.detail || "Could not mark as completed.";
      toast.error(typeof msg === "string" ? msg : "Could not mark as completed.");
    } finally {
      setCompletingAndAsking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500 mr-2">Filter</span>
        {[
          ["all", `All (${bookings.length})`],
          ...STATUS_ORDER.map((s) => [s, `${BOOKING_STATUS_META[s].label} (${bookings.filter((b) => b.status === s).length})`]),
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            data-testid={`filter-bookings-${k}`}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === k ? "bg-brand-500 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-brand-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500" data-testid="bookings-empty">
            No bookings match this filter.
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
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((b) => (
                <TableRow
                  key={b.id}
                  data-testid={`booking-row-${b.id}`}
                  className="cursor-pointer hover:bg-slate-50/60"
                  onClick={() => setSelected(b)}
                >
                  <TableCell>
                    <div className="font-semibold text-slate-900">{b.name}</div>
                    {b.notes && (
                      <div className="text-xs text-slate-500 mt-1 max-w-xs truncate">{b.notes}</div>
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
                    <div className="font-semibold text-slate-900">{b.service_date}</div>
                    <div className="text-xs text-slate-500">{b.time_slot}</div>
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <div className="flex items-start gap-1.5 text-sm text-slate-700">
                      <MapPin className="h-3 w-3 mt-0.5 text-brand-500 flex-shrink-0" />
                      <span className="truncate">{b.address}</span>
                    </div>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={b.status}
                      onValueChange={(v) => quickStatusChange(b, v)}
                    >
                      <SelectTrigger
                        data-testid={`booking-status-${b.id}`}
                        className={`h-9 w-36 rounded-full text-xs font-semibold border ${BOOKING_STATUS_META[b.status]?.cls || ""}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_ORDER.map((s) => (
                          <SelectItem key={s} value={s} data-testid={`status-option-${s}`}>
                            {BOOKING_STATUS_META[s].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">{fmtDate(b.created_at)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirmDelete(b)}
                      data-testid={`delete-booking-${b.id}`}
                      className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Detail Sheet */}
      <Sheet open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto" data-testid="booking-detail-sheet">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-2xl tracking-tight">
                  {selected.name}
                </SheetTitle>
                <SheetDescription>
                  Booking submitted {fmtDate(selected.created_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-4 pb-6 border-b border-slate-100">
                <InfoRow icon={Mail} label="Email" value={<a href={`mailto:${selected.email}`} className="text-brand-600 hover:underline">{selected.email}</a>} />
                <InfoRow icon={Phone} label="Phone" value={<a href={`tel:${selected.phone}`} className="text-brand-600 hover:underline">{selected.phone}</a>} />
                <InfoRow icon={MapPin} label="Address" value={selected.address} />
                <InfoRow icon={CalendarLucide} label="Service date" value={selected.service_date} />
                <InfoRow icon={Clock} label="Time window" value={selected.time_slot} />
                {selected.notes && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500 mb-2">Customer note</div>
                    <div className="text-sm text-slate-700 leading-relaxed p-4 bg-slate-50 rounded-xl">
                      {selected.notes}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-5">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">Status</Label>
                  <Select value={draft.status} onValueChange={(v) => setDraft({ ...draft, status: v })}>
                    <SelectTrigger data-testid="detail-status-select" className="h-11 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_ORDER.map((s) => (
                        <SelectItem key={s} value={s}>{BOOKING_STATUS_META[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">Internal notes</Label>
                  <Textarea
                    data-testid="detail-admin-notes"
                    value={draft.admin_notes}
                    onChange={(e) => setDraft({ ...draft, admin_notes: e.target.value })}
                    placeholder="Internal notes for the team (customer won't see these)…"
                    rows={4}
                    className="rounded-xl resize-none"
                  />
                </div>

                {draft.status === "cancelled" && draft.status !== selected.status && (
                  <div className="space-y-2">
                    <Label className="text-slate-700 font-semibold text-sm">Cancellation reason (optional)</Label>
                    <Input
                      data-testid="detail-cancel-reason"
                      value={draft.cancellation_reason}
                      onChange={(e) => setDraft({ ...draft, cancellation_reason: e.target.value })}
                      placeholder="Weather, scheduling conflict, etc."
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}

                <div className="flex items-start gap-3 p-4 rounded-xl bg-brand-50/60 border border-brand-100">
                  <Checkbox
                    id="notify-customer"
                    data-testid="detail-notify-customer"
                    checked={draft.notify_customer}
                    onCheckedChange={(v) => setDraft({ ...draft, notify_customer: !!v })}
                    className="mt-0.5"
                  />
                  <Label htmlFor="notify-customer" className="cursor-pointer">
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <Send className="h-4 w-4 text-brand-600" />
                      Notify customer on confirm / cancel
                    </div>
                    <div className="text-xs text-slate-500 mt-1 font-normal">
                      Sends a confirmation or cancellation email + SMS when status changes.
                    </div>
                  </Label>
                </div>

                {/* Ask for review — only after completion */}
                {selected.status === "completed" && (
                  <div
                    data-testid="detail-review-request-block"
                    className="flex items-start gap-3 p-4 rounded-xl bg-amber-50/60 border border-amber-100"
                  >
                    <Star className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        Ask for a Google review
                        {selected.review_requested_at && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                            <CheckCircle2 className="h-3 w-3" />
                            Sent
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        {selected.review_requested_at
                          ? `Sent ${fmtDate(selected.review_requested_at)}. You can re-send anytime.`
                          : "Sends a templated email + SMS with your Google review link. Set the link in Settings → Review requests."}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={requestReview}
                        disabled={requestingReview}
                        data-testid="detail-request-review-btn"
                        className="mt-3 rounded-full bg-amber-500 hover:bg-amber-600 text-white"
                      >
                        <Star className="h-3.5 w-3.5 mr-1.5" />
                        {requestingReview
                          ? "Sending…"
                          : selected.review_requested_at
                          ? "Re-send request"
                          : "Ask for review"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Combo: Mark completed & ask for review — only when NOT yet completed */}
                {selected.status !== "completed" && (
                  <div
                    data-testid="detail-complete-and-ask-block"
                    className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50/60 border border-emerald-100"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900">Job finished today?</div>
                      <div className="text-xs text-slate-600 mt-1">
                        Marks this booking <strong>completed</strong> and fires a review request to {selected.name} in one shot.
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={completeAndAskForReview}
                        disabled={completingAndAsking}
                        data-testid="detail-complete-and-ask-btn"
                        className="mt-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Star className="h-3.5 w-3.5 mr-1.5" />
                        {completingAndAsking ? "Working…" : "Mark completed & ask for review"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-4">
                  <Button
                    onClick={saveDetail}
                    disabled={saving}
                    data-testid="detail-save-btn"
                    className="rounded-full bg-brand-500 hover:bg-brand-600 flex-1 min-w-[140px]"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setSelected(null)}
                    className="rounded-full"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Close
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmDelete(selected)}
                    data-testid="detail-delete-btn"
                    className="rounded-full border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete confirm */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => !v && setConfirmDelete(null)}>
        <AlertDialogContent data-testid="delete-booking-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {confirmDelete?.name}'s booking on {confirmDelete?.service_date}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={doDelete}
              data-testid="delete-booking-confirm"
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="h-8 w-8 rounded-lg bg-brand-50 grid place-items-center flex-shrink-0 mt-0.5">
        <Icon className="h-4 w-4 text-brand-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">{label}</div>
        <div className="text-sm text-slate-800 mt-0.5 break-words">{value}</div>
      </div>
    </div>
  );
}
