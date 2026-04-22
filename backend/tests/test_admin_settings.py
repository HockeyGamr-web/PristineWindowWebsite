"""Tests for settings + admin PATCH/DELETE workflow (iteration 3)."""
import os
import time
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
PASSCODE = "pristine2025"
AUTH = {"X-Admin-Passcode": PASSCODE}

DEFAULT_WEEKLY = {d: True for d in
                  ["monday", "tuesday", "wednesday", "thursday",
                   "friday", "saturday", "sunday"]}
DEFAULT_SLOTS = [
    {"value": "Morning", "label": "Morning · 7:00 – 10:00 AM"},
    {"value": "Midday", "label": "Midday · 10:00 AM – 1:00 PM"},
    {"value": "Afternoon", "label": "Afternoon · 1:00 – 5:00 PM"},
]


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _reset_settings(c):
    c.patch(
        f"{API}/admin/settings",
        json={"time_slots": DEFAULT_SLOTS,
              "weekly_schedule": DEFAULT_WEEKLY,
              "blocked_dates": []},
        headers=AUTH, timeout=30,
    )


@pytest.fixture(scope="module", autouse=True)
def _cleanup(client):
    _reset_settings(client)
    yield
    # Final cleanup: delete any TEST_ bookings / quotes, reset settings
    b = client.get(f"{API}/admin/bookings", headers=AUTH, timeout=30).json()
    for row in b:
        if str(row.get("name", "")).startswith("TEST_"):
            client.delete(f"{API}/admin/bookings/{row['id']}",
                          headers=AUTH, timeout=30)
    q = client.get(f"{API}/admin/quotes", headers=AUTH, timeout=30).json()
    for row in q:
        if str(row.get("name", "")).startswith("TEST_"):
            client.delete(f"{API}/admin/quotes/{row['id']}",
                          headers=AUTH, timeout=30)
    _reset_settings(client)


# ---------- Public GET /api/settings ----------
def test_public_settings_no_auth(client):
    r = client.get(f"{API}/settings", timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert "time_slots" in data and isinstance(data["time_slots"], list)
    assert "weekly_schedule" in data
    for d in DEFAULT_WEEKLY:
        assert d in data["weekly_schedule"]
    assert "blocked_dates" in data and isinstance(data["blocked_dates"], list)


# ---------- PATCH /api/admin/settings ----------
def test_admin_settings_requires_auth(client):
    r = client.patch(f"{API}/admin/settings", json={"blocked_dates": []}, timeout=30)
    assert r.status_code == 401


def test_admin_settings_update_persists(client):
    new_slots = [
        {"value": "Morning", "label": "Morning 7–10"},
        {"value": "Evening", "label": "Evening 5–8"},
    ]
    new_weekly = dict(DEFAULT_WEEKLY)
    new_weekly["sunday"] = False
    future = (date.today() + timedelta(days=30)).isoformat()
    r = client.patch(f"{API}/admin/settings",
                     json={"time_slots": new_slots,
                           "weekly_schedule": new_weekly,
                           "blocked_dates": [future]},
                     headers=AUTH, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["weekly_schedule"]["sunday"] is False
    assert future in data["blocked_dates"]
    assert any(s["value"] == "Evening" for s in data["time_slots"])

    # Verify via public GET
    pub = client.get(f"{API}/settings", timeout=30).json()
    assert pub["weekly_schedule"]["sunday"] is False
    assert future in pub["blocked_dates"]
    # restore
    _reset_settings(client)


def test_admin_settings_duplicate_slot_values_400(client):
    r = client.patch(f"{API}/admin/settings",
                     json={"time_slots": [
                         {"value": "Morning", "label": "A"},
                         {"value": "Morning", "label": "B"},
                     ]}, headers=AUTH, timeout=30)
    assert r.status_code == 400


def test_admin_settings_invalid_blocked_date_400(client):
    r = client.patch(f"{API}/admin/settings",
                     json={"blocked_dates": ["not-a-date"]},
                     headers=AUTH, timeout=30)
    assert r.status_code == 400


# ---------- Booking settings enforcement ----------
def _next_weekday(target_weekday: int) -> date:
    today = date.today()
    days_ahead = (target_weekday - today.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    return today + timedelta(days=days_ahead)


def test_booking_rejected_on_closed_weekday(client):
    # Close Sunday only (weekday=6)
    weekly = dict(DEFAULT_WEEKLY)
    weekly["sunday"] = False
    r = client.patch(f"{API}/admin/settings",
                     json={"weekly_schedule": weekly},
                     headers=AUTH, timeout=30)
    assert r.status_code == 200
    sun = _next_weekday(6).isoformat()
    rb = client.post(f"{API}/bookings", json={
        "name": "TEST_ClosedDay", "email": "cd@example.com",
        "phone": "5054122300", "address": "1 Main",
        "service_date": sun, "time_slot": "Morning"}, timeout=30)
    assert rb.status_code == 400, rb.text
    _reset_settings(client)


def test_booking_rejected_on_blocked_date(client):
    blocked = (date.today() + timedelta(days=14)).isoformat()
    client.patch(f"{API}/admin/settings",
                 json={"blocked_dates": [blocked]},
                 headers=AUTH, timeout=30)
    rb = client.post(f"{API}/bookings", json={
        "name": "TEST_Blocked", "email": "bl@example.com",
        "phone": "5054122300", "address": "1 Main",
        "service_date": blocked, "time_slot": "Morning"}, timeout=30)
    assert rb.status_code == 400
    _reset_settings(client)


def test_booking_rejected_unknown_time_slot(client):
    future = (date.today() + timedelta(days=5)).isoformat()
    rb = client.post(f"{API}/bookings", json={
        "name": "TEST_BadSlot", "email": "bs@example.com",
        "phone": "5054122300", "address": "1 Main",
        "service_date": future, "time_slot": "Midnight"}, timeout=30)
    assert rb.status_code == 400


# ---------- Admin PATCH/DELETE bookings ----------
@pytest.fixture()
def seed_booking(client):
    future = (date.today() + timedelta(days=9)).isoformat()
    r = client.post(f"{API}/bookings", json={
        "name": "TEST_AdmPatch", "email": "ap@example.com",
        "phone": "5054122300", "address": "1 Main",
        "service_date": future, "time_slot": "Morning"}, timeout=30)
    assert r.status_code == 201
    return r.json()


def test_admin_patch_booking_status(client, seed_booking):
    bid = seed_booking["id"]
    r = client.patch(f"{API}/admin/bookings/{bid}",
                     json={"status": "confirmed", "admin_notes": "ok"},
                     headers=AUTH, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["status"] == "confirmed"
    assert d["admin_notes"] == "ok"
    assert d["updated_at"] is not None


def test_admin_patch_booking_invalid_status(client, seed_booking):
    bid = seed_booking["id"]
    r = client.patch(f"{API}/admin/bookings/{bid}",
                     json={"status": "totally_bogus"},
                     headers=AUTH, timeout=30)
    assert r.status_code == 400


def test_admin_patch_notify_graceful(client, seed_booking, caplog):
    bid = seed_booking["id"]
    t0 = time.time()
    r = client.patch(f"{API}/admin/bookings/{bid}",
                     json={"status": "confirmed", "notify_customer": True},
                     headers=AUTH, timeout=30)
    elapsed = time.time() - t0
    assert r.status_code == 200, r.text
    assert elapsed < 10


def test_admin_delete_booking_and_404(client, seed_booking):
    bid = seed_booking["id"]
    r = client.delete(f"{API}/admin/bookings/{bid}",
                      headers=AUTH, timeout=30)
    assert r.status_code == 204
    # subsequent PATCH → 404
    r2 = client.patch(f"{API}/admin/bookings/{bid}",
                      json={"status": "confirmed"},
                      headers=AUTH, timeout=30)
    assert r2.status_code == 404


# ---------- Admin PATCH/DELETE quotes ----------
@pytest.fixture()
def seed_quote(client):
    r = client.post(f"{API}/quotes", json={
        "name": "TEST_Quote", "email": "q@example.com",
        "phone": "5054122300", "address": "1 Main",
        "property_type": "Single Family Home",
        "message": "Need a quote"}, timeout=30)
    assert r.status_code == 201
    return r.json()


def test_admin_patch_quote_status_and_notes(client, seed_quote):
    qid = seed_quote["id"]
    r = client.patch(f"{API}/admin/quotes/{qid}",
                     json={"status": "contacted", "admin_notes": "called"},
                     headers=AUTH, timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "contacted"
    assert d["admin_notes"] == "called"


def test_admin_patch_quote_invalid_status(client, seed_quote):
    qid = seed_quote["id"]
    r = client.patch(f"{API}/admin/quotes/{qid}",
                     json={"status": "nope"},
                     headers=AUTH, timeout=30)
    assert r.status_code == 400


def test_admin_delete_quote(client, seed_quote):
    qid = seed_quote["id"]
    r = client.delete(f"{API}/admin/quotes/{qid}",
                      headers=AUTH, timeout=30)
    assert r.status_code == 204
    r2 = client.patch(f"{API}/admin/quotes/{qid}",
                      json={"status": "contacted"},
                      headers=AUTH, timeout=30)
    assert r2.status_code == 404


# ---------- Expanded stats ----------
def test_admin_stats_full_shape(client):
    r = client.get(f"{API}/admin/stats", headers=AUTH, timeout=30)
    assert r.status_code == 200
    d = r.json()
    for k in ("today_bookings", "this_week_bookings", "confirmed_bookings",
              "completed_bookings", "pending_bookings", "conversion_rate",
              "converted_quotes", "bookings", "quotes"):
        assert k in d, f"missing {k}"
    assert isinstance(d["conversion_rate"], (int, float))
