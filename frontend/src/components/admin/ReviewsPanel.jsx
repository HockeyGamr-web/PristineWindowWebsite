import { useEffect, useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Trash2, Save, Star, Eye, EyeOff, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const fmtDate = (v) => {
  if (!v) return "";
  try { return format(new Date(v), "MMM d, yyyy"); } catch { return ""; }
};

const emptyDraft = {
  author_name: "",
  location: "",
  rating: 5,
  text: "",
  published: true,
  featured: false,
};

export default function ReviewsPanel({ api }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.listReviews();
      setReviews(r.data || []);
    } catch (e) {
      toast.error("Could not load reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetDraft = () => {
    setDraft(emptyDraft);
    setAdding(false);
  };

  const submitNew = async (e) => {
    e.preventDefault();
    if (!draft.author_name.trim() || !draft.text.trim()) {
      toast.error("Name and review text are required.");
      return;
    }
    setSaving(true);
    try {
      await api.createReview(draft);
      toast.success("Review added.");
      resetDraft();
      load();
    } catch (err) {
      const msg = err?.response?.data?.detail || "Failed to add review.";
      toast.error(typeof msg === "string" ? msg : "Failed to add review.");
    } finally {
      setSaving(false);
    }
  };

  const saveExisting = async (r, changes) => {
    try {
      await api.updateReview(r.id, changes);
      setReviews((curr) => curr.map((x) => (x.id === r.id ? { ...x, ...changes } : x)));
    } catch (e) {
      toast.error("Could not update review.");
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteReview(confirmDelete.id);
      toast.success("Review deleted.");
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast.error("Delete failed.");
    }
  };

  return (
    <div className="space-y-8" data-testid="reviews-panel">
      {/* Add new */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
              <MessageSquareQuote className="h-4 w-4" /> Reviews
            </div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">
              Showcase customer quotes
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Published reviews appear on the homepage. When none are published, the site shows your default 4.2★ testimonials.
            </p>
          </div>
          {!adding && (
            <Button onClick={() => setAdding(true)} data-testid="add-review-btn" className="rounded-full bg-brand-500 hover:bg-brand-600">
              <Plus className="h-4 w-4 mr-1.5" />
              Add review
            </Button>
          )}
        </div>

        {adding && (
          <form
            onSubmit={submitNew}
            data-testid="review-form"
            className="p-6 rounded-2xl bg-slate-50/60 border border-slate-100 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Author name</Label>
                <Input
                  data-testid="review-author"
                  value={draft.author_name}
                  onChange={(e) => setDraft({ ...draft, author_name: e.target.value })}
                  placeholder="Sarah K."
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Location</Label>
                <Input
                  data-testid="review-location"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  placeholder="White Rock, NM"
                  className="h-11 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Rating</Label>
              <StarPicker rating={draft.rating} onChange={(r) => setDraft({ ...draft, rating: r })} testIdPrefix="review-star" />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Review text</Label>
              <Textarea
                data-testid="review-text"
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                placeholder="They did an amazing job, on time and streak-free!"
                rows={4}
                className="rounded-xl resize-none"
              />
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="inline-flex items-center gap-3 cursor-pointer">
                <Switch
                  data-testid="review-published"
                  checked={draft.published}
                  onCheckedChange={(v) => setDraft({ ...draft, published: v })}
                />
                <span className="text-sm font-semibold text-slate-700">Publish on site</span>
              </label>
              <label className="inline-flex items-center gap-3 cursor-pointer">
                <Switch
                  data-testid="review-featured"
                  checked={draft.featured}
                  onCheckedChange={(v) => setDraft({ ...draft, featured: v })}
                />
                <span className="text-sm font-semibold text-slate-700">Featured</span>
              </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={saving} data-testid="review-submit" className="rounded-full bg-brand-500 hover:bg-brand-600">
                <Save className="h-4 w-4 mr-1.5" />
                {saving ? "Saving…" : "Save review"}
              </Button>
              <Button type="button" variant="outline" onClick={resetDraft} className="rounded-full">
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* List */}
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="font-heading text-xl font-black tracking-tight text-slate-900">
            {reviews.length} review{reviews.length !== 1 ? "s" : ""}
          </div>
          <div className="text-xs text-slate-500 uppercase tracking-[0.2em] font-semibold">
            {reviews.filter((r) => r.published).length} published
          </div>
        </div>
        {loading ? (
          <div className="p-12 text-center text-slate-500" data-testid="reviews-loading">Loading…</div>
        ) : reviews.length === 0 ? (
          <div className="p-12 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl" data-testid="reviews-empty">
            No reviews yet. Add your first one above.
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                onSave={(c) => saveExisting(r, c)}
                onDelete={() => setConfirmDelete(r)}
              />
            ))}
          </div>
        )}
      </section>

      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => !v && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {confirmDelete?.author_name}'s review. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} data-testid="review-delete-confirm" className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StarPicker({ rating, onChange, testIdPrefix = "star" }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          data-testid={`${testIdPrefix}-${n}`}
          className="p-1"
          aria-label={`${n} star${n !== 1 ? "s" : ""}`}
        >
          <Star className={`h-6 w-6 ${n <= rating ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-300"}`} />
        </button>
      ))}
    </div>
  );
}

function ReviewCard({ review, onSave, onDelete }) {
  const [author, setAuthor] = useState(review.author_name);
  const [location, setLocation] = useState(review.location || "");
  const [rating, setRating] = useState(review.rating);
  const [text, setText] = useState(review.text);

  const dirty =
    author !== review.author_name ||
    location !== (review.location || "") ||
    rating !== review.rating ||
    text !== review.text;

  return (
    <article
      data-testid={`review-card-${review.id}`}
      className={`p-5 rounded-2xl border ${review.published ? "border-slate-100 bg-white" : "border-dashed border-slate-200 bg-slate-50/60"}`}
    >
      <div className="flex items-start gap-4">
        <div className="flex-1 space-y-3 min-w-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author"
              data-testid={`review-author-${review.id}`}
              className="h-10 rounded-lg font-semibold"
            />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              data-testid={`review-location-${review.id}`}
              className="h-10 rounded-lg"
            />
          </div>
          <StarPicker rating={rating} onChange={setRating} testIdPrefix={`review-star-${review.id}`} />
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            data-testid={`review-text-${review.id}`}
            className="rounded-lg resize-none"
          />
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <Switch
                data-testid={`review-publish-${review.id}`}
                checked={review.published}
                onCheckedChange={(v) => onSave({ published: v })}
              />
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                {review.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {review.published ? "Published" : "Hidden"}
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <Switch
                data-testid={`review-feature-${review.id}`}
                checked={review.featured}
                onCheckedChange={(v) => onSave({ featured: v })}
              />
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Featured</span>
            </label>
            <div className="flex-1" />
            <span className="text-xs text-slate-400">Added {fmtDate(review.created_at)}</span>
            <Button
              size="sm"
              disabled={!dirty}
              onClick={() => onSave({ author_name: author, location, rating, text })}
              data-testid={`review-save-${review.id}`}
              className="rounded-full bg-brand-500 hover:bg-brand-600 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              Save
            </Button>
            <Button
              size="icon"
              variant="outline"
              onClick={onDelete}
              data-testid={`review-delete-${review.id}`}
              className="h-9 w-9 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
