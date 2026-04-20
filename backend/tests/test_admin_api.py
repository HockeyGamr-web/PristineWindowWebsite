"""Admin endpoint tests + graceful notification behavior."""
import os
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
PASSCODE = "pristine2025"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- /api/admin/auth ----------
def test_admin_auth_correct_passcode(client):
    r = client.post(f"{API}/admin/auth", json={"passcode": PASSCODE}, timeout=30)
    assert r.status_code == 200
    assert r.json() == {"ok": True}


def test_admin_auth_wrong_passcode(client):
    r = client.post(f"{API}/admin/auth", json={"passcode": "wrong"}, timeout=30)
    assert r.status_code == 401


# ---------- Header guard ----------
def test_admin_bookings_no_header_401(client):
    r = client.get(f"{API}/admin/bookings", timeout=30)
    assert r.status_code == 401


def test_admin_bookings_wrong_header_401(client):
    r = client.get(f"{API}/admin/bookings", headers={"X-Admin-Passcode": "nope"}, timeout=30)
    assert r.status_code == 401


def test_admin_bookings_correct_header_200(client):
    r = client.get(f"{API}/admin/bookings", headers={"X-Admin-Passcode": PASSCODE}, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    for item in data:
        assert "_id" not in item
        assert "id" in item


def test_admin_quotes_correct_header_200(client):
    r = client.get(f"{API}/admin/quotes", headers={"X-Admin-Passcode": PASSCODE}, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)


def test_admin_quotes_no_header_401(client):
    r = client.get(f"{API}/admin/quotes", timeout=30)
    assert r.status_code == 401


def test_admin_stats_correct_header(client):
    r = client.get(f"{API}/admin/stats", headers={"X-Admin-Passcode": PASSCODE}, timeout=30)
    assert r.status_code == 200
    data = r.json()
    for key in ("bookings", "quotes", "pending_bookings"):
        assert key in data
        assert isinstance(data[key], int)


def test_admin_stats_no_header_401(client):
    r = client.get(f"{API}/admin/stats", timeout=30)
    assert r.status_code == 401


# ---------- Notifications graceful no-op ----------
def test_create_booking_graceful_without_notifications(client):
    """With RESEND/TWILIO env empty, booking should still 201 quickly."""
    import time

    future = (date.today() + timedelta(days=7)).isoformat()
    payload = {
        "name": "TEST_NotifyGraceful",
        "email": "test_notify@example.com",
        "phone": "5054122301",
        "address": "789 Elm St, White Rock NM",
        "service_date": future,
        "time_slot": "Afternoon",
        "notes": "TEST graceful notification",
    }
    t0 = time.time()
    r = client.post(f"{API}/bookings", json=payload, timeout=30)
    elapsed = time.time() - t0
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["status"] == "pending"
    assert data["name"] == payload["name"]
    # should be fast since notifications are background tasks + no-op
    assert elapsed < 10, f"Booking took {elapsed}s — expected <10s"


def test_booking_past_date_still_400(client):
    past = (date.today() - timedelta(days=1)).isoformat()
    r = client.post(
        f"{API}/bookings",
        json={
            "name": "TEST_PastAdm",
            "email": "pastadm@example.com",
            "phone": "5054122300",
            "address": "1 Main",
            "service_date": past,
            "time_slot": "Morning",
        },
        timeout=30,
    )
    assert r.status_code == 400


def test_booking_invalid_email_still_422(client):
    future = (date.today() + timedelta(days=4)).isoformat()
    r = client.post(
        f"{API}/bookings",
        json={
            "name": "TEST_BadEmailAdm",
            "email": "not-an-email",
            "phone": "5054122300",
            "address": "1 Main",
            "service_date": future,
            "time_slot": "Morning",
        },
        timeout=30,
    )
    assert r.status_code == 422
