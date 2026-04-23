from fastapi import FastAPI, APIRouter, HTTPException, Header, BackgroundTasks, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
import asyncio
from datetime import datetime, timezone, date, timedelta

from notifications import (
    send_email_notification,
    send_sms_notification,
    format_booking_email,
    format_booking_sms,
    send_customer_confirmation,
    send_customer_cancellation,
    send_review_request,
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Pristine Window Cleaning API")
api_router = APIRouter(prefix="/api")


# ---------- Constants ----------
BOOKING_STATUSES = {"pending", "confirmed", "completed", "cancelled", "no_show"}
QUOTE_STATUSES = {"new", "contacted", "converted", "declined"}
DEFAULT_TIME_SLOTS = [
    {"value": "Morning", "label": "Morning · 7:00 – 10:00 AM"},
    {"value": "Midday", "label": "Midday · 10:00 AM – 1:00 PM"},
    {"value": "Afternoon", "label": "Afternoon · 1:00 – 5:00 PM"},
]
DEFAULT_WEEKLY = {
    "monday": True, "tuesday": True, "wednesday": True, "thursday": True,
    "friday": True, "saturday": True, "sunday": True,
}


# ---------- Models ----------
class BookingCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    address: str = Field(..., min_length=4, max_length=300)
    service_date: str = Field(..., description="ISO date YYYY-MM-DD")
    time_slot: str
    notes: Optional[str] = Field(default="", max_length=1000)


class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    address: str
    service_date: str
    time_slot: str
    notes: str = ""
    status: str = "pending"
    admin_notes: str = ""
    review_requested_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class BookingUpdate(BaseModel):
    status: Optional[str] = None
    admin_notes: Optional[str] = None
    notify_customer: bool = False
    cancellation_reason: Optional[str] = None


class QuoteCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    address: Optional[str] = Field(default="", max_length=300)
    property_type: str = Field(default="Single Family Home")
    window_count: Optional[str] = Field(default="")
    message: Optional[str] = Field(default="", max_length=1000)


class Quote(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    address: str = ""
    property_type: str
    window_count: str = ""
    message: str = ""
    status: str = "new"
    admin_notes: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class QuoteUpdate(BaseModel):
    status: Optional[str] = None
    admin_notes: Optional[str] = None


class TimeSlot(BaseModel):
    value: str = Field(..., min_length=1, max_length=40)
    label: str = Field(..., min_length=1, max_length=120)


class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    time_slots: List[TimeSlot] = Field(default_factory=lambda: [TimeSlot(**s) for s in DEFAULT_TIME_SLOTS])
    weekly_schedule: Dict[str, bool] = Field(default_factory=lambda: dict(DEFAULT_WEEKLY))
    blocked_dates: List[str] = Field(default_factory=list)  # YYYY-MM-DD
    google_review_url: str = ""


class SettingsUpdate(BaseModel):
    time_slots: Optional[List[TimeSlot]] = None
    weekly_schedule: Optional[Dict[str, bool]] = None
    blocked_dates: Optional[List[str]] = None
    google_review_url: Optional[str] = None


# ---------- Gallery / Reviews ----------
MAX_IMAGE_BYTES = 3_500_000  # ~3.5MB raw base64


class GalleryImageCreate(BaseModel):
    caption: str = Field(default="", max_length=160)
    label: str = Field(default="", max_length=40)
    data_url: str = Field(..., description="data:image/...;base64,... URL")
    order: Optional[int] = None


class GalleryImageUpdate(BaseModel):
    caption: Optional[str] = Field(default=None, max_length=160)
    label: Optional[str] = Field(default=None, max_length=40)
    order: Optional[int] = None


class GalleryImage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    caption: str = ""
    label: str = ""
    data_url: str
    order: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ReviewCreate(BaseModel):
    author_name: str = Field(..., min_length=1, max_length=80)
    location: str = Field(default="", max_length=80)
    rating: int = Field(..., ge=1, le=5)
    text: str = Field(..., min_length=3, max_length=1200)
    published: bool = True
    featured: bool = False


class ReviewUpdate(BaseModel):
    author_name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    location: Optional[str] = Field(default=None, max_length=80)
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    text: Optional[str] = Field(default=None, min_length=3, max_length=1200)
    published: Optional[bool] = None
    featured: Optional[bool] = None


class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    author_name: str
    location: str = ""
    rating: int
    text: str
    published: bool = True
    featured: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AdminAuth(BaseModel):
    passcode: str


# ---------- Admin guard ----------
async def require_admin(x_admin_passcode: str = Header(default="", alias="X-Admin-Passcode")) -> None:
    expected = os.environ.get("ADMIN_PASSCODE", "").strip()
    if not expected or x_admin_passcode.strip() != expected:
        raise HTTPException(status_code=401, detail="Invalid admin passcode")


# ---------- Settings helpers ----------
SETTINGS_DOC_ID = "default"
WEEKDAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


async def _get_settings() -> Settings:
    doc = await db.settings.find_one({"_id": SETTINGS_DOC_ID}, {"_id": 0})
    if not doc:
        return Settings()
    return Settings(**doc)


async def _save_settings(s: Settings) -> None:
    await db.settings.update_one(
        {"_id": SETTINGS_DOC_ID},
        {"$set": s.model_dump()},
        upsert=True,
    )


# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"message": "Pristine Window Cleaning API"}


@api_router.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


# ---------- Public settings ----------
@api_router.get("/settings", response_model=Settings)
async def public_settings():
    return await _get_settings()


# ---------- Bookings ----------
async def _notify_new_booking(booking_dict: dict) -> None:
    subject, html = format_booking_email(booking_dict)
    sms_body = format_booking_sms(booking_dict)
    await asyncio.gather(
        send_email_notification(subject, html),
        send_sms_notification(sms_body),
    )


@api_router.post("/bookings", response_model=Booking, status_code=201)
async def create_booking(payload: BookingCreate, background_tasks: BackgroundTasks):
    # Validate date
    try:
        parsed = date.fromisoformat(payload.service_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="service_date must be YYYY-MM-DD")
    if parsed < date.today():
        raise HTTPException(status_code=400, detail="service_date cannot be in the past")

    settings = await _get_settings()

    # Weekly schedule check
    weekday = WEEKDAY_NAMES[parsed.weekday()]
    if not settings.weekly_schedule.get(weekday, True):
        raise HTTPException(status_code=400, detail="We're closed on that day. Please pick another date.")

    # Blocked dates check
    if payload.service_date in settings.blocked_dates:
        raise HTTPException(status_code=400, detail="That date is unavailable. Please pick another.")

    # Time slot must be one we offer
    valid_slots = {s.value for s in settings.time_slots}
    if payload.time_slot not in valid_slots:
        raise HTTPException(status_code=400, detail="Invalid time slot.")

    booking = Booking(**payload.model_dump())
    doc = booking.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = None
    await db.bookings.insert_one(doc)

    background_tasks.add_task(_notify_new_booking, doc)
    return booking


@api_router.get("/bookings", response_model=List[Booking])
async def list_bookings():
    docs = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for d in docs:
        for k in ("created_at", "updated_at", "review_requested_at"):
            if isinstance(d.get(k), str):
                try:
                    d[k] = datetime.fromisoformat(d[k])
                except ValueError:
                    d[k] = None
    return docs


# ---------- Quotes ----------
@api_router.post("/quotes", response_model=Quote, status_code=201)
async def create_quote(payload: QuoteCreate):
    quote = Quote(**payload.model_dump())
    doc = quote.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = None
    await db.quotes.insert_one(doc)
    return quote


@api_router.get("/quotes", response_model=List[Quote])
async def list_quotes():
    docs = await db.quotes.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for d in docs:
        for k in ("created_at", "updated_at"):
            if isinstance(d.get(k), str):
                try:
                    d[k] = datetime.fromisoformat(d[k])
                except ValueError:
                    d[k] = None
    return docs


# ---------- Admin ----------
@api_router.post("/admin/auth")
async def admin_auth(payload: AdminAuth):
    expected = os.environ.get("ADMIN_PASSCODE", "").strip()
    if not expected or payload.passcode.strip() != expected:
        raise HTTPException(status_code=401, detail="Invalid passcode")
    return {"ok": True}


@api_router.get("/admin/bookings", response_model=List[Booking])
async def admin_list_bookings(_: None = Depends(require_admin)):
    return await list_bookings()


@api_router.patch("/admin/bookings/{booking_id}", response_model=Booking)
async def admin_update_booking(
    booking_id: str,
    payload: BookingUpdate,
    background_tasks: BackgroundTasks,
    _: None = Depends(require_admin),
):
    existing = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Booking not found")

    updates: Dict[str, Any] = {}
    previous_status = existing.get("status", "pending")

    if payload.status is not None:
        if payload.status not in BOOKING_STATUSES:
            raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {sorted(BOOKING_STATUSES)}")
        updates["status"] = payload.status
    if payload.admin_notes is not None:
        updates["admin_notes"] = payload.admin_notes

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.bookings.update_one({"id": booking_id}, {"$set": updates})
    merged = {**existing, **updates}

    # Fire customer notification on status transitions
    if payload.notify_customer and payload.status and payload.status != previous_status:
        if payload.status == "confirmed":
            background_tasks.add_task(send_customer_confirmation, merged)
        elif payload.status == "cancelled":
            background_tasks.add_task(
                send_customer_cancellation, merged, payload.cancellation_reason or ""
            )

    # Normalize datetimes for response
    for k in ("created_at", "updated_at"):
        v = merged.get(k)
        if isinstance(v, str):
            try:
                merged[k] = datetime.fromisoformat(v)
            except ValueError:
                merged[k] = None
    return merged


@api_router.delete("/admin/bookings/{booking_id}", status_code=204)
async def admin_delete_booking(booking_id: str, _: None = Depends(require_admin)):
    result = await db.bookings.delete_one({"id": booking_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    return None


@api_router.post("/admin/bookings/{booking_id}/request_review")
async def admin_request_review(
    booking_id: str,
    background_tasks: BackgroundTasks,
    _: None = Depends(require_admin),
):
    existing = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Booking not found")

    settings = await _get_settings()
    review_url = (settings.google_review_url or "").strip()
    if not review_url:
        raise HTTPException(
            status_code=400,
            detail="Set your Google review link in Settings → Review requests first.",
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"review_requested_at": now_iso, "updated_at": now_iso}},
    )
    background_tasks.add_task(send_review_request, existing, review_url)
    return {"ok": True, "review_requested_at": now_iso}


@api_router.get("/admin/quotes", response_model=List[Quote])
async def admin_list_quotes(_: None = Depends(require_admin)):
    return await list_quotes()


@api_router.patch("/admin/quotes/{quote_id}", response_model=Quote)
async def admin_update_quote(
    quote_id: str,
    payload: QuoteUpdate,
    _: None = Depends(require_admin),
):
    existing = await db.quotes.find_one({"id": quote_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Quote not found")

    updates: Dict[str, Any] = {}
    if payload.status is not None:
        if payload.status not in QUOTE_STATUSES:
            raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {sorted(QUOTE_STATUSES)}")
        updates["status"] = payload.status
    if payload.admin_notes is not None:
        updates["admin_notes"] = payload.admin_notes

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.quotes.update_one({"id": quote_id}, {"$set": updates})
    merged = {**existing, **updates}
    for k in ("created_at", "updated_at"):
        v = merged.get(k)
        if isinstance(v, str):
            try:
                merged[k] = datetime.fromisoformat(v)
            except ValueError:
                merged[k] = None
    return merged


@api_router.delete("/admin/quotes/{quote_id}", status_code=204)
async def admin_delete_quote(quote_id: str, _: None = Depends(require_admin)):
    result = await db.quotes.delete_one({"id": quote_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quote not found")
    return None


@api_router.get("/admin/stats")
async def admin_stats(_: None = Depends(require_admin)):
    today = date.today().isoformat()
    week_start = (date.today() - timedelta(days=date.today().weekday())).isoformat()

    bookings_count = await db.bookings.count_documents({})
    quotes_count = await db.quotes.count_documents({})
    pending_count = await db.bookings.count_documents({"status": "pending"})
    confirmed_count = await db.bookings.count_documents({"status": "confirmed"})
    completed_count = await db.bookings.count_documents({"status": "completed"})
    today_count = await db.bookings.count_documents({"service_date": today})
    this_week_count = await db.bookings.count_documents({"service_date": {"$gte": week_start}})
    converted_quotes = await db.quotes.count_documents({"status": "converted"})
    conversion_rate = round((converted_quotes / quotes_count) * 100, 1) if quotes_count else 0.0

    return {
        "bookings": bookings_count,
        "quotes": quotes_count,
        "pending_bookings": pending_count,
        "confirmed_bookings": confirmed_count,
        "completed_bookings": completed_count,
        "today_bookings": today_count,
        "this_week_bookings": this_week_count,
        "converted_quotes": converted_quotes,
        "conversion_rate": conversion_rate,
    }


@api_router.get("/admin/settings", response_model=Settings)
async def admin_get_settings(_: None = Depends(require_admin)):
    return await _get_settings()


@api_router.patch("/admin/settings", response_model=Settings)
async def admin_update_settings(payload: SettingsUpdate, _: None = Depends(require_admin)):
    current = await _get_settings()
    if payload.time_slots is not None:
        if not payload.time_slots:
            raise HTTPException(status_code=400, detail="At least one time slot is required.")
        # Ensure unique values
        values = [s.value for s in payload.time_slots]
        if len(set(values)) != len(values):
            raise HTTPException(status_code=400, detail="Time slot values must be unique.")
        current.time_slots = payload.time_slots
    if payload.weekly_schedule is not None:
        current.weekly_schedule = {k: bool(v) for k, v in payload.weekly_schedule.items() if k in WEEKDAY_NAMES}
        # Make sure all 7 keys exist; missing keys default to True
        for d in WEEKDAY_NAMES:
            current.weekly_schedule.setdefault(d, True)
    if payload.blocked_dates is not None:
        clean_dates = []
        for s in payload.blocked_dates:
            try:
                date.fromisoformat(s)
                clean_dates.append(s)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid blocked date: {s}")
        current.blocked_dates = sorted(set(clean_dates))
    if payload.google_review_url is not None:
        url = payload.google_review_url.strip()
        if url and not (url.startswith("http://") or url.startswith("https://")):
            raise HTTPException(status_code=400, detail="google_review_url must be a full http(s) URL.")
        current.google_review_url = url
    await _save_settings(current)
    return current


# ---------- Gallery (public + admin) ----------
def _validate_data_url(data_url: str) -> None:
    if not data_url.startswith("data:image/"):
        raise HTTPException(status_code=400, detail="data_url must be an image data URL.")
    if len(data_url) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image too large. Please resize below ~2MB.")


def _hydrate_dates(d: dict) -> dict:
    for k in ("created_at",):
        v = d.get(k)
        if isinstance(v, str):
            try:
                d[k] = datetime.fromisoformat(v)
            except ValueError:
                d[k] = datetime.now(timezone.utc)
    return d


@api_router.get("/gallery", response_model=List[GalleryImage])
async def public_list_gallery():
    docs = await db.gallery_images.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    return [_hydrate_dates(d) for d in docs]


@api_router.post("/admin/gallery", response_model=GalleryImage, status_code=201)
async def admin_create_gallery_image(payload: GalleryImageCreate, _: None = Depends(require_admin)):
    _validate_data_url(payload.data_url)
    # Default order = max+1
    if payload.order is None:
        last = await db.gallery_images.find_one({}, {"order": 1, "_id": 0}, sort=[("order", -1)])
        next_order = (last.get("order", 0) + 1) if last else 0
    else:
        next_order = payload.order
    img = GalleryImage(
        caption=payload.caption,
        label=payload.label,
        data_url=payload.data_url,
        order=next_order,
    )
    doc = img.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.gallery_images.insert_one(doc)
    return img


@api_router.patch("/admin/gallery/{image_id}", response_model=GalleryImage)
async def admin_update_gallery_image(
    image_id: str, payload: GalleryImageUpdate, _: None = Depends(require_admin)
):
    existing = await db.gallery_images.find_one({"id": image_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Image not found")
    updates: Dict[str, Any] = {}
    for k in ("caption", "label", "order"):
        v = getattr(payload, k)
        if v is not None:
            updates[k] = v
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.gallery_images.update_one({"id": image_id}, {"$set": updates})
    merged = {**existing, **updates}
    return _hydrate_dates(merged)


@api_router.delete("/admin/gallery/{image_id}", status_code=204)
async def admin_delete_gallery_image(image_id: str, _: None = Depends(require_admin)):
    res = await db.gallery_images.delete_one({"id": image_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Image not found")
    return None


@api_router.get("/admin/gallery", response_model=List[GalleryImage])
async def admin_list_gallery(_: None = Depends(require_admin)):
    return await public_list_gallery()


# ---------- Reviews (public + admin) ----------
@api_router.get("/reviews", response_model=List[Review])
async def public_list_reviews():
    docs = await db.reviews.find({"published": True}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [_hydrate_dates(d) for d in docs]


@api_router.get("/admin/reviews", response_model=List[Review])
async def admin_list_reviews(_: None = Depends(require_admin)):
    docs = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [_hydrate_dates(d) for d in docs]


@api_router.post("/admin/reviews", response_model=Review, status_code=201)
async def admin_create_review(payload: ReviewCreate, _: None = Depends(require_admin)):
    review = Review(**payload.model_dump())
    doc = review.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.reviews.insert_one(doc)
    return review


@api_router.patch("/admin/reviews/{review_id}", response_model=Review)
async def admin_update_review(review_id: str, payload: ReviewUpdate, _: None = Depends(require_admin)):
    existing = await db.reviews.find_one({"id": review_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Review not found")
    updates: Dict[str, Any] = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None or k in ("published", "featured")}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.reviews.update_one({"id": review_id}, {"$set": updates})
    merged = {**existing, **updates}
    return _hydrate_dates(merged)


@api_router.delete("/admin/reviews/{review_id}", status_code=204)
async def admin_delete_review(review_id: str, _: None = Depends(require_admin)):
    res = await db.reviews.delete_one({"id": review_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return None


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
