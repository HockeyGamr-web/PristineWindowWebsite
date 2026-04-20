"""Backend tests for Pristine Window Cleaning API."""
import os
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://sparkle-clean-131.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Health ----------
def test_health(client):
    r = client.get(f"{API}/health", timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"


# ---------- Bookings ----------
def test_create_booking_success(client):
    future = (date.today() + timedelta(days=5)).isoformat()
    payload = {
        "name": "TEST_John Doe",
        "email": "test_john@example.com",
        "phone": "5054122300",
        "address": "123 Main St, White Rock NM",
        "service_date": future,
        "time_slot": "Morning",
        "notes": "TEST booking",
    }
    r = client.post(f"{API}/bookings", json=payload, timeout=30)
    assert r.status_code == 201, r.text
    data = r.json()
    assert "id" in data and isinstance(data["id"], str)
    assert data["status"] == "pending"
    assert data["name"] == payload["name"]
    assert data["service_date"] == future
    assert data["time_slot"] == "Morning"
    assert "_id" not in data


def test_create_booking_past_date(client):
    past = (date.today() - timedelta(days=2)).isoformat()
    payload = {
        "name": "TEST_Past",
        "email": "test_past@example.com",
        "phone": "5054122300",
        "address": "123 Main St",
        "service_date": past,
        "time_slot": "Morning",
    }
    r = client.post(f"{API}/bookings", json=payload, timeout=30)
    assert r.status_code == 400


def test_create_booking_invalid_email(client):
    future = (date.today() + timedelta(days=3)).isoformat()
    payload = {
        "name": "TEST_Bad Email",
        "email": "not-an-email",
        "phone": "5054122300",
        "address": "123 Main St",
        "service_date": future,
        "time_slot": "Morning",
    }
    r = client.post(f"{API}/bookings", json=payload, timeout=30)
    assert r.status_code == 422


def test_list_bookings_no_mongo_id(client):
    r = client.get(f"{API}/bookings", timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    for item in data:
        assert "_id" not in item
        assert "id" in item
    # newest first: compare created_at dates
    if len(data) >= 2:
        assert data[0]["created_at"] >= data[1]["created_at"]


# ---------- Quotes ----------
def test_create_quote_success(client):
    payload = {
        "name": "TEST_Quote User",
        "email": "test_quote@example.com",
        "phone": "5054122300",
        "address": "456 Oak Ave, White Rock NM",
        "property_type": "Single Family Home",
        "window_count": "10-20",
        "message": "TEST quote message",
    }
    r = client.post(f"{API}/quotes", json=payload, timeout=30)
    assert r.status_code == 201, r.text
    data = r.json()
    assert "id" in data
    assert data["status"] == "new"
    assert data["name"] == payload["name"]
    assert "_id" not in data


def test_list_quotes_no_mongo_id(client):
    r = client.get(f"{API}/quotes", timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    for item in data:
        assert "_id" not in item
        assert "id" in item
