"""Iteration 6 backend tests:
- Public homepage data fallback (gallery + reviews) and admin-added override
- Combo 'mark completed + request review' flow via two sequential admin endpoints
"""
import os
import uuid
from datetime import date, timedelta
from pathlib import Path

import pytest
import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
assert BASE_URL, "REACT_APP_BACKEND_URL must be set"
ADMIN_PASSCODE = "pristine2025"
HEADERS = {"X-Admin-Passcode": ADMIN_PASSCODE, "Content-Type": "application/json"}
SAMPLE_URL = "https://g.page/r/sample/review"
TINY_PNG = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)


@pytest.fixture(scope="module", autouse=True)
def cleanup_settings():
    yield
    requests.patch(
        f"{BASE_URL}/api/admin/settings",
        headers=HEADERS,
        json={"google_review_url": ""},
        timeout=10,
    )


def _new_booking(status="pending"):
    future = (date.today() + timedelta(days=7)).isoformat()
    payload = {
        "name": f"TEST_Iter6 {uuid.uuid4().hex[:6]}",
        "email": "test_iter6@example.com",
        "phone": "5051234567",
        "address": "123 TEST St",
        "service_date": future,
        "time_slot": "Morning",
        "notes": "TEST iter6",
    }
    r = requests.post(f"{BASE_URL}/api/bookings", json=payload, timeout=10)
    assert r.status_code == 201, r.text
    return r.json()["id"]


def _delete_booking(bid):
    requests.delete(f"{BASE_URL}/api/admin/bookings/{bid}", headers=HEADERS, timeout=10)


# ---------- Public endpoints behavior ----------
class TestPublicData:
    def test_public_gallery_endpoint_ok(self):
        r = requests.get(f"{BASE_URL}/api/gallery", timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_public_reviews_endpoint_ok(self):
        r = requests.get(f"{BASE_URL}/api/reviews", timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ---------- Admin gallery upload + delete ----------
class TestAdminGallery:
    def test_create_and_delete_gallery_image(self):
        payload = {"data_url": TINY_PNG, "label": "TEST_iter6 chip", "caption": "TEST_iter6 caption"}
        r = requests.post(
            f"{BASE_URL}/api/admin/gallery", headers=HEADERS, json=payload, timeout=15
        )
        assert r.status_code in (200, 201), r.text
        gid = r.json().get("id")
        assert gid

        # Verify in public list
        public = requests.get(f"{BASE_URL}/api/gallery", timeout=10).json()
        assert any(item.get("id") == gid for item in public)

        # Cleanup
        d = requests.delete(
            f"{BASE_URL}/api/admin/gallery/{gid}", headers=HEADERS, timeout=10
        )
        assert d.status_code in (200, 204)
        public2 = requests.get(f"{BASE_URL}/api/gallery", timeout=10).json()
        assert not any(item.get("id") == gid for item in public2)


# ---------- Admin reviews publish + delete ----------
class TestAdminReviews:
    def test_create_and_delete_published_review(self):
        payload = {
            "author_name": "TEST_Iter6 Reviewer",
            "location": "TEST City",
            "rating": 5,
            "text": "TEST iter6 review text",
            "published": True,
        }
        r = requests.post(
            f"{BASE_URL}/api/admin/reviews", headers=HEADERS, json=payload, timeout=10
        )
        assert r.status_code in (200, 201), r.text
        rid = r.json().get("id")
        assert rid

        public = requests.get(f"{BASE_URL}/api/reviews", timeout=10).json()
        assert any(rv.get("id") == rid for rv in public)

        d = requests.delete(
            f"{BASE_URL}/api/admin/reviews/{rid}", headers=HEADERS, timeout=10
        )
        assert d.status_code in (200, 204)
        public2 = requests.get(f"{BASE_URL}/api/reviews", timeout=10).json()
        assert not any(rv.get("id") == rid for rv in public2)


# ---------- Combo flow simulating UI 'Mark completed & ask for review' ----------
class TestComboCompleteAndAsk:
    def test_combo_without_url_status_changes_but_review_400(self):
        # Ensure URL is empty
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": ""},
            timeout=10,
        )
        bid = _new_booking()
        try:
            # Step 1: PATCH status=completed
            up = requests.patch(
                f"{BASE_URL}/api/admin/bookings/{bid}",
                headers=HEADERS,
                json={"status": "completed", "notify_customer": False},
                timeout=10,
            )
            assert up.status_code == 200, up.text
            assert up.json().get("status") == "completed"

            # Step 2: request_review should fail with 400
            rr = requests.post(
                f"{BASE_URL}/api/admin/bookings/{bid}/request_review",
                headers=HEADERS,
                timeout=10,
            )
            assert rr.status_code == 400

            # Booking remains completed
            bookings = requests.get(
                f"{BASE_URL}/api/admin/bookings", headers=HEADERS, timeout=10
            ).json()
            match = next((b for b in bookings if b["id"] == bid), None)
            assert match is not None
            assert match["status"] == "completed"
            assert match.get("review_requested_at") in (None, "")
        finally:
            _delete_booking(bid)

    def test_combo_with_url_succeeds(self):
        requests.patch(
            f"{BASE_URL}/api/admin/settings",
            headers=HEADERS,
            json={"google_review_url": SAMPLE_URL},
            timeout=10,
        )
        bid = _new_booking()
        try:
            up = requests.patch(
                f"{BASE_URL}/api/admin/bookings/{bid}",
                headers=HEADERS,
                json={"status": "completed", "notify_customer": False},
                timeout=10,
            )
            assert up.status_code == 200

            rr = requests.post(
                f"{BASE_URL}/api/admin/bookings/{bid}/request_review",
                headers=HEADERS,
                timeout=10,
            )
            assert rr.status_code == 200, rr.text
            assert rr.json().get("ok") is True

            bookings = requests.get(
                f"{BASE_URL}/api/admin/bookings", headers=HEADERS, timeout=10
            ).json()
            match = next((b for b in bookings if b["id"] == bid), None)
            assert match is not None
            assert match["status"] == "completed"
            assert match.get("review_requested_at")
        finally:
            _delete_booking(bid)
            requests.patch(
                f"{BASE_URL}/api/admin/settings",
                headers=HEADERS,
                json={"google_review_url": ""},
                timeout=10,
            )
