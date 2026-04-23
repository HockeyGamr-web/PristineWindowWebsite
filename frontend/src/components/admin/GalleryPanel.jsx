import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Upload, Trash2, ArrowUp, ArrowDown, Save, Plus, Image as ImageIcon, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MAX_LONG_EDGE = 1600;   // resize longer edge to 1600px
const JPEG_QUALITY = 0.85;

/** Downsize + re-encode an image file to a JPEG data URL under ~2MB. */
async function fileToResizedDataUrl(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = dataUrl;
  });
  let { width, height } = img;
  const longest = Math.max(width, height);
  if (longest > MAX_LONG_EDGE) {
    const scale = MAX_LONG_EDGE / longest;
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

export default function GalleryPanel({ api }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [pendingCaption, setPendingCaption] = useState("");
  const [pendingLabel, setPendingLabel] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.listGallery();
      setImages(r.data || []);
    } catch (e) {
      toast.error("Could not load gallery.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file later
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    setUploading(true);
    try {
      const data_url = await fileToResizedDataUrl(file);
      await api.createGalleryImage({
        caption: pendingCaption,
        label: pendingLabel,
        data_url,
      });
      toast.success("Photo uploaded.");
      setPendingCaption("");
      setPendingLabel("");
      load();
    } catch (err) {
      const msg = err?.response?.data?.detail || "Upload failed.";
      toast.error(typeof msg === "string" ? msg : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const saveMeta = async (img, changes) => {
    try {
      await api.updateGalleryImage(img.id, changes);
      // optimistic local update
      setImages((curr) => curr.map((x) => (x.id === img.id ? { ...x, ...changes } : x)));
    } catch (e) {
      toast.error("Could not save changes.");
    }
  };

  const move = async (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const a = images[i];
    const b = images[j];
    try {
      await Promise.all([
        api.updateGalleryImage(a.id, { order: b.order }),
        api.updateGalleryImage(b.id, { order: a.order }),
      ]);
      load();
    } catch (e) {
      toast.error("Could not reorder.");
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteGalleryImage(confirmDelete.id);
      toast.success("Photo removed.");
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast.error("Delete failed.");
    }
  };

  return (
    <div className="space-y-8" data-testid="gallery-panel">
      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
          <Upload className="h-4 w-4" /> Upload
        </div>
        <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">Add a new photo</h3>
        <p className="text-sm text-slate-500 mt-1">
          Images are auto-resized to fit under ~2MB. JPEG, PNG, or HEIC.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-700 font-semibold text-sm">Caption (alt text)</Label>
            <Input
              data-testid="upload-caption-input"
              value={pendingCaption}
              onChange={(e) => setPendingCaption(e.target.value)}
              placeholder="Before & after of a second-story picture window"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700 font-semibold text-sm">Chip label (shown on photo)</Label>
            <Input
              data-testid="upload-label-input"
              value={pendingLabel}
              onChange={(e) => setPendingLabel(e.target.value)}
              placeholder="After · White Rock, NM"
              className="h-11 rounded-xl"
            />
          </div>
        </div>

        <div className="mt-5">
          <label
            data-testid="upload-file-label"
            className={`flex items-center justify-center gap-2 rounded-full h-12 px-6 font-semibold cursor-pointer transition-all ${
              uploading
                ? "bg-slate-100 text-slate-400 cursor-wait"
                : "bg-brand-500 hover:bg-brand-600 text-white hover:-translate-y-0.5 hover:shadow-md"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Choose photo & upload
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={onPickFile}
              disabled={uploading}
              className="hidden"
              data-testid="upload-file-input"
            />
          </label>
        </div>
      </section>

      <section className="bg-white border border-slate-100 rounded-3xl p-8">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-brand-600 mb-1">
              <ImageIcon className="h-4 w-4" /> Gallery
            </div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-slate-900">
              {images.length} custom photo{images.length !== 1 ? "s" : ""}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Drag-free reordering with the arrows. When empty, the public site shows default stock photos.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500" data-testid="gallery-loading">Loading…</div>
        ) : images.length === 0 ? (
          <div className="p-12 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl" data-testid="gallery-empty">
            No custom photos yet. Upload your first one above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {images.map((img, i) => (
              <GalleryCard
                key={img.id}
                img={img}
                onSave={(changes) => saveMeta(img, changes)}
                onUp={() => move(i, -1)}
                onDown={() => move(i, +1)}
                onDelete={() => setConfirmDelete(img)}
                canUp={i > 0}
                canDown={i < images.length - 1}
              />
            ))}
          </div>
        )}
      </section>

      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => !v && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this photo?</AlertDialogTitle>
            <AlertDialogDescription>
              It will disappear from the public gallery immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} data-testid="gallery-delete-confirm" className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function GalleryCard({ img, onSave, onUp, onDown, onDelete, canUp, canDown }) {
  const [caption, setCaption] = useState(img.caption || "");
  const [label, setLabel] = useState(img.label || "");
  const dirty = caption !== (img.caption || "") || label !== (img.label || "");

  return (
    <div
      data-testid={`gallery-card-${img.id}`}
      className="rounded-3xl border border-slate-100 overflow-hidden bg-white shadow-sm"
    >
      <div className="aspect-video bg-slate-100 relative">
        <img src={img.data_url} alt={img.caption || "gallery image"} className="absolute inset-0 w-full h-full object-cover" />
        {label && (
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              {label}
            </span>
          </div>
        )}
      </div>
      <div className="p-5 space-y-3">
        <div className="space-y-1">
          <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Caption</Label>
          <Input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Short description"
            data-testid={`gallery-caption-${img.id}`}
            className="h-10 rounded-lg"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] uppercase tracking-[0.2em] font-semibold text-slate-500">Chip label</Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="After · White Rock, NM"
            data-testid={`gallery-label-${img.id}`}
            className="h-10 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-2 pt-2">
          <Button
            size="sm"
            disabled={!dirty}
            onClick={() => onSave({ caption, label })}
            data-testid={`gallery-save-${img.id}`}
            className="rounded-full bg-brand-500 hover:bg-brand-600 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save
          </Button>
          <div className="flex-1" />
          <Button size="icon" variant="outline" onClick={onUp} disabled={!canUp} data-testid={`gallery-up-${img.id}`} className="h-9 w-9 rounded-lg">
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={onDown} disabled={!canDown} data-testid={`gallery-down-${img.id}`} className="h-9 w-9 rounded-lg">
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={onDelete} data-testid={`gallery-delete-${img.id}`} className="h-9 w-9 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
