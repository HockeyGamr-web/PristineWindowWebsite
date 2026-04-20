from fastapi import FastAPI, APIRouter, HTTPException, Header, BackgroundTasks, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
import asyncio
from datetime import datetime, timezone, date

from notifications import (
    send_email_notification,
    send_sms_notification,
    format_booking_email,
    format_booking_sms,
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Pristine Window Cleaning API")
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
class BookingCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    address: str = Field(..., min_length=4, max_length=300)
    service_date: str = Field(..., description="ISO date YYYY-MM-DD")
    time_slot: str = Field(..., description="Morning | Midday | Afternoon")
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
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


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
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AdminAuth(BaseModel):
    passcode: str


# ---------- Admin guard ----------
async def require_admin(x_admin_passcode: str = Header(default="", alias="X-Admin-Passcode")) -> None:
    expected = os.environ.get("ADMIN_PASSCODE", "").strip()
    if not expected or x_admin_passcode.strip() != expected:
        raise HTTPException(status_code=401, detail="Invalid admin passcode")


# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"message": "Pristine Window Cleaning API"}


@api_router.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


# ---------- Bookings ----------
async def _notify_new_booking(booking_dict: dict) -> None:
    subject, html = format_booking_email(booking_dict)
    sms_body = format_booking_sms(booking_dict)
    # Run both concurrently; neither raises.
    await asyncio.gather(
        send_email_notification(subject, html),
        send_sms_notification(sms_body),
    )


@api_router.post("/bookings", response_model=Booking, status_code=201)
async def create_booking(payload: BookingCreate, background_tasks: BackgroundTasks):
    try:
        parsed = date.fromisoformat(payload.service_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="service_date must be YYYY-MM-DD")
    if parsed < date.today():
        raise HTTPException(status_code=400, detail="service_date cannot be in the past")

    booking = Booking(**payload.model_dump())
    doc = booking.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.bookings.insert_one(doc)

    # Fire-and-forget notifications (email + SMS). Both are graceful.
    background_tasks.add_task(_notify_new_booking, doc)

    return booking


@api_router.get("/bookings", response_model=List[Booking])
async def list_bookings():
    docs = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for d in docs:
        if isinstance(d.get('created_at'), str):
            try:
                d['created_at'] = datetime.fromisoformat(d['created_at'])
            except ValueError:
                d['created_at'] = datetime.now(timezone.utc)
    return docs


# ---------- Quotes ----------
@api_router.post("/quotes", response_model=Quote, status_code=201)
async def create_quote(payload: QuoteCreate):
    quote = Quote(**payload.model_dump())
    doc = quote.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.quotes.insert_one(doc)
    return quote


@api_router.get("/quotes", response_model=List[Quote])
async def list_quotes():
    docs = await db.quotes.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for d in docs:
        if isinstance(d.get('created_at'), str):
            try:
                d['created_at'] = datetime.fromisoformat(d['created_at'])
            except ValueError:
                d['created_at'] = datetime.now(timezone.utc)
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


@api_router.get("/admin/quotes", response_model=List[Quote])
async def admin_list_quotes(_: None = Depends(require_admin)):
    return await list_quotes()


@api_router.get("/admin/stats")
async def admin_stats(_: None = Depends(require_admin)):
    bookings_count = await db.bookings.count_documents({})
    quotes_count = await db.quotes.count_documents({})
    pending_count = await db.bookings.count_documents({"status": "pending"})
    return {
        "bookings": bookings_count,
        "quotes": quotes_count,
        "pending_bookings": pending_count,
    }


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
