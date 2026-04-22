import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Mail, Phone, Trash2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { QUOTE_STATUS_META } from "@/lib/adminApi";

const STATUS_ORDER = ["new", "contacted", "converted", "declined"];

const fmtDate = (v) => {
  if (!v) return "—";
  try { return format(new Date(v), "MMM d, yyyy · h:mm a"); } catch { return String(v); }
};

export default function QuotesTable({ quotes, api, onChange }) {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState({ status: "", admin_notes: "" });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    if (selected) setDraft({ status: selected.status, admin_notes: selected.admin_notes || "" });
  }, [selected]);

  const filtered = filter === "all" ? quotes : quotes.filter((q) => q.status === filter);

  const quickStatusChange = async (q, newStatus) => {
    if (q.status === newStatus) return;
    try {
      await api.updateQuote(q.id, { status: newStatus });
      toast.success(`Quote marked ${QUOTE_STATUS_META[newStatus].label.toLowerCase()}.`);
      onChange();
    } catch (e) {
      toast.error("Could not update quote.");
    }
  };

  const saveDetail = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.updateQuote(selected.id, { status: draft.status, admin_notes: draft.admin_notes });
      toast.success("Quote updated.");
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
      await api.deleteQuote(confirmDelete.id);
      toast.success("Quote deleted.");
      setConfirmDelete(null);
      setSelected(null);
      onChange();
    } catch (e) {
      toast.error("Delete failed.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500 mr-2">Filter</span>
        {[
          ["all", `All (${quotes.length})`],
          ...STATUS_ORDER.map((s) => [s, `${QUOTE_STATUS_META[s].label} (${quotes.filter((q) => q.status === s).length})`]),
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            data-testid={`filter-quotes-${k}`}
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
          <div className="p-12 text-center text-slate-500" data-testid="quotes-empty">
            No quotes match this filter.
          </div>
        ) : (
          <Table data-testid="quotes-table">
            <TableHeader>
              <TableRow className="bg-slate-50/70">
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((q) => (
                <TableRow
                  key={q.id}
                  data-testid={`quote-row-${q.id}`}
                  className="cursor-pointer hover:bg-slate-50/60"
                  onClick={() => setSelected(q)}
                >
                  <TableCell className="font-semibold text-slate-900">{q.name}</TableCell>
                  <TableCell>
                    <div className="text-sm text-slate-700 flex items-center gap-1.5">
                      <Mail className="h-3 w-3 text-brand-500" />
                      {q.email}
                    </div>
                    <div className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
                      <Phone className="h-3 w-3 text-brand-500" />
                      {q.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-slate-700">{q.property_type}</div>
                    {q.window_count && (<div className="text-xs text-slate-500">{q.window_count} windows</div>)}
                  </TableCell>
                  <TableCell className="max-w-md text-sm text-slate-700 truncate">{q.message || "—"}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select value={q.status} onValueChange={(v) => quickStatusChange(q, v)}>
                      <SelectTrigger
                        data-testid={`quote-status-${q.id}`}
                        className={`h-9 w-36 rounded-full text-xs font-semibold border ${QUOTE_STATUS_META[q.status]?.cls || ""}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_ORDER.map((s) => (
                          <SelectItem key={s} value={s}>{QUOTE_STATUS_META[s].label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">{fmtDate(q.created_at)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirmDelete(q)}
                      data-testid={`delete-quote-${q.id}`}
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

      <Sheet open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto" data-testid="quote-detail-sheet">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-2xl tracking-tight">{selected.name}</SheetTitle>
                <SheetDescription>Quote submitted {fmtDate(selected.created_at)}</SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-3 pb-6 border-b border-slate-100 text-sm">
                <div><span className="font-semibold text-slate-900">Email:</span> <a href={`mailto:${selected.email}`} className="text-brand-600 hover:underline">{selected.email}</a></div>
                <div><span className="font-semibold text-slate-900">Phone:</span> <a href={`tel:${selected.phone}`} className="text-brand-600 hover:underline">{selected.phone}</a></div>
                {selected.address && <div><span className="font-semibold text-slate-900">Address:</span> {selected.address}</div>}
                <div><span className="font-semibold text-slate-900">Property:</span> {selected.property_type}{selected.window_count ? ` · ${selected.window_count} windows` : ""}</div>
                {selected.message && (
                  <div className="pt-3">
                    <div className="text-xs uppercase tracking-[0.2em] font-semibold text-slate-500 mb-2">Message</div>
                    <div className="p-4 bg-slate-50 rounded-xl text-slate-700 leading-relaxed">{selected.message}</div>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-5">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">Status</Label>
                  <Select value={draft.status} onValueChange={(v) => setDraft({ ...draft, status: v })}>
                    <SelectTrigger data-testid="quote-detail-status" className="h-11 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_ORDER.map((s) => (
                        <SelectItem key={s} value={s}>{QUOTE_STATUS_META[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-sm">Internal notes</Label>
                  <Textarea
                    data-testid="quote-detail-notes"
                    value={draft.admin_notes}
                    onChange={(e) => setDraft({ ...draft, admin_notes: e.target.value })}
                    rows={4}
                    placeholder="Follow-up details, quoted price, etc."
                    className="rounded-xl resize-none"
                  />
                </div>
                <div className="flex flex-wrap gap-3 pt-4">
                  <Button onClick={saveDetail} disabled={saving} data-testid="quote-detail-save" className="rounded-full bg-brand-500 hover:bg-brand-600 flex-1 min-w-[140px]">
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                  <Button variant="outline" onClick={() => setSelected(null)} className="rounded-full">
                    <X className="h-4 w-4 mr-2" />
                    Close
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmDelete(selected)}
                    data-testid="quote-detail-delete"
                    className="rounded-full border-rose-200 text-rose-600 hover:bg-rose-50"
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

      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => !v && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this quote?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {confirmDelete?.name}'s quote request. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} data-testid="delete-quote-confirm" className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
