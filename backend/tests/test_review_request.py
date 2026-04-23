"""Tests for the 'Ask for a Google review' feature.

Covers:
- Settings.google_review_url field (GET/PATCH validation)
- POST /api/admin/bookings/{id}/request_review
- Idempotent re-send / 401 / 404 / graceful no-op behavior
"""
import os
import uuid
from datetime import date, timedelta

import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
assert BASE_URL, "REACT_APP_BACKEND_URL must be set"
ADMIN_PASSCODE = "pristine2025"
HEADERS = {"X-Admin-Passcode": ADMIN_PASSCODE, "Content-Type": "application/json"}
SAMPLE_URL = "https://g.page/r/sample/review"


@pytest.fixture(scope="module")
def reset_review_url():
    """Ensure google_review_url is reset to '' at the end."""
    yield
    requests.patch(
        f"{BASE_URL}/api/admin/settings",
        headers=HEADERS,
        json={"google_review_url": ""},
        timeout=10,
    )


@pytest.fixture
def booking_id():
    """Create a booking and clean it up after."""
    future = (date.today() + timedelta(days=7)).isoformat()
    payload = {
        "name": f"TEST_Review {uuid.uuid4().hex[:6]}",
        "email": "test_review@example.com",
        "phone": "5051234567",
        "address": "123 TEST St",
        "service_date": future,
        "time_slot": "Morning",
        "notes": "TEST review request",
    }
    r = requests.post(f"{BASE_URL}/api/bookings", json=payload, timeout=10)
    assert r.status_code == 201, r.text
    bid = r.json()["id"]
    yield bid
    requests.delete(f"{BASE_URL}/api/admin/bookings/{bid}", headers=HEADERS, timeout=10)


# ---------- Settings.google_review_url ----------
class TestSettingsGoogleReviewUrl:
    def test_public_settings_includes_field(self, reset_review_url):
        r = requests.get(f"{BASE_URL}/api/settings", timeout=10)
        assert r.status_code == 200
        assert "google_review_url" in r.json()

    def test_admin_settings_includes_field(self, reset_review_url):
        r = requests.get(f"{BASE_URL}/api/admin/settings", headers=HEADERS, timeout=10)
        assert r.status_code == 200
        assert "google_review_url" in r.json()

    def test_patch_valid_https_url(self, reset_review_url):
        r = requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        assert r.status_code == 200
        assert r.json()["google_review_url"] == SAMPLE_URL

        # Verify persistence via GET
        g = requests.get(f"{BASE_URL}/api/admin/settings", headers=HEADERS, timeout=10)
        assert g.json()["google_review_url"] == SAMPLE_URL

    def test_patch_rejects_non_http_url(self, reset_review_url):
        r = requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": "ftp://invalid.com"},
            timeout=10,
        )
        assert r.status_code == 400
        assert "http" in r.json().get("detail", "").lower()

    def test_patch_rejects_plain_string(self, reset_review_url):
        r = requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": "not-a-url"},
            timeout=10,
        )
        assert r.status_code == 400

    def test_patch_clear_with_empty_string(self, reset_review_url):
        # Set first
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        # Clear
        r = requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": ""},
            timeout=10,
        )
        assert r.status_code == 200
        assert r.json()["google_review_url"] == ""


# ---------- POST /admin/bookings/{id}/request_review ----------
class TestRequestReviewEndpoint:
    def test_requires_admin_passcode(self, booking_id, reset_review_url):
        r = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            timeout=10,
        )
        assert r.status_code == 401

    def test_returns_404_for_nonexistent_booking(self, reset_review_url):
        # Set URL first so we know it's not a 400
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        r = requests.post(
            f"{BASE_URL}/api/admin/bookings/does-not-exist/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r.status_code == 404

    def test_returns_400_when_url_empty(self, booking_id, reset_review_url):
        # Clear URL
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": ""},
            timeout=10,
        )
        r = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r.status_code == 400
        detail = r.json().get("detail", "")
        assert "settings" in detail.lower() or "review" in detail.lower()

    def test_success_after_url_set(self, booking_id, reset_review_url):
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        r = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r.status_code == 200
        body = r.json()
        assert body.get("ok") is True
        assert "review_requested_at" in body
        assert isinstance(body["review_requested_at"], str)

        # Verify booking doc has review_requested_at
        bookings = requests.get(
            f"{BASE_URL}/api/admin/bookings", headers=HEADERS, timeout=10
        ).json()
        match = next((b for b in bookings if b["id"] == booking_id), None)
        assert match is not None
        assert match.get("review_requested_at") is not None

    def test_idempotent_resend_updates_timestamp(self, booking_id, reset_review_url):
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        r1 = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r1.status_code == 200
        ts1 = r1.json()["review_requested_at"]

        import time
        time.sleep(1.1)

        r2 = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r2.status_code == 200
        ts2 = r2.json()["review_requested_at"]
        assert ts2 != ts1, "Re-send should update review_requested_at"

    def test_graceful_noop_with_empty_env(self, booking_id, reset_review_url):
        """Even when RESEND/TWILIO env empty, endpoint returns 200 (notifications run in background)."""
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        r = requests.post(
            f"{BASE_URL}/api/admin/bookings/{booking_id}/request_review",
            headers=HEADERS,
            timeout=10,
        )
        assert r.status_code == 200
        assert r.json().get("ok") is True
