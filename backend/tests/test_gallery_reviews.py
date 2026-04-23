"""Gallery + Reviews public/admin endpoint tests."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
PASSCODE = "pristine2025"
ADMIN_HEADERS = {"X-Admin-Passcode": PASSCODE, "Content-Type": "application/json"}

# Tiny valid base64 PNG (1x1)
TINY_PNG = (
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42m"
    "NkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- created-id tracking for cleanup ----------
_created = {"gallery": [], "reviews": []}


@pytest.fixture(scope="module", autouse=True)
def cleanup_after_module(client):
    yield
    for gid in _created["gallery"]:
        try:
            client.delete(f"{API}/admin/gallery/{gid}", headers=ADMIN_HEADERS, timeout=15)
        except Exception:
            pass
    for rid in _created["reviews"]:
        try:
            client.delete(f"{API}/admin/reviews/{rid}", headers=ADMIN_HEADERS, timeout=15)
        except Exception:
            pass


# ---------- Public GET ----------
class TestPublicGetGallery:
    def test_public_gallery_no_auth_200(self, client):
        r = client.get(f"{API}/gallery", timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_public_reviews_no_auth_200(self, client):
        r = client.get(f"{API}/reviews", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        for rev in data:
            assert rev.get("published") is True


# ---------- Admin Gallery CRUD ----------
class TestAdminGallery:
    def test_admin_gallery_no_header_401(self, client):
        r = client.post(f"{API}/admin/gallery", json={"data_url": TINY_PNG}, timeout=15)
        assert r.status_code == 401

    def test_admin_gallery_get_no_header_401(self, client):
        r = client.get(f"{API}/admin/gallery", timeout=15)
        assert r.status_code == 401

    def test_create_gallery_invalid_data_url_400(self, client):
        r = client.post(
            f"{API}/admin/gallery",
            json={"data_url": "not-a-data-url", "caption": "TEST_bad"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 400

    def test_create_gallery_success_201(self, client):
        payload = {"caption": "TEST_cap1", "label": "TEST_lbl1", "data_url": TINY_PNG}
        r = client.post(f"{API}/admin/gallery", json=payload, headers=ADMIN_HEADERS, timeout=15)
        assert r.status_code == 201, r.text
        data = r.json()
        for k in ("id", "caption", "label", "order", "created_at", "data_url"):
            assert k in data
        assert data["caption"] == "TEST_cap1"
        assert data["label"] == "TEST_lbl1"
        assert "_id" not in data
        _created["gallery"].append(data["id"])

    def test_admin_list_gallery_includes_created(self, client):
        r = client.get(f"{API}/admin/gallery", headers=ADMIN_HEADERS, timeout=15)
        assert r.status_code == 200
        ids = [d["id"] for d in r.json()]
        assert _created["gallery"][0] in ids
        # Verify ordered by order ASC
        orders = [d["order"] for d in r.json()]
        assert orders == sorted(orders)

    def test_public_gallery_includes_created(self, client):
        r = client.get(f"{API}/gallery", timeout=15)
        assert r.status_code == 200
        ids = [d["id"] for d in r.json()]
        assert _created["gallery"][0] in ids

    def test_patch_gallery_success(self, client):
        gid = _created["gallery"][0]
        r = client.patch(
            f"{API}/admin/gallery/{gid}",
            json={"caption": "TEST_cap1_updated", "label": "TEST_lbl_updated", "order": 99},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["caption"] == "TEST_cap1_updated"
        assert data["label"] == "TEST_lbl_updated"
        assert data["order"] == 99

    def test_patch_gallery_404(self, client):
        r = client.patch(
            f"{API}/admin/gallery/nonexistent-id-12345",
            json={"caption": "x"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 404

    def test_delete_gallery_204(self, client):
        # Create a throwaway image, then delete it
        r = client.post(
            f"{API}/admin/gallery",
            json={"caption": "TEST_delme", "data_url": TINY_PNG},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 201
        gid = r.json()["id"]

        d = client.delete(f"{API}/admin/gallery/{gid}", headers=ADMIN_HEADERS, timeout=15)
        assert d.status_code == 204

        # Subsequent PATCH returns 404
        p = client.patch(
            f"{API}/admin/gallery/{gid}",
            json={"caption": "x"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert p.status_code == 404


# ---------- Admin Reviews CRUD ----------
class TestAdminReviews:
    def test_admin_reviews_no_header_401(self, client):
        r = client.post(
            f"{API}/admin/reviews",
            json={"author_name": "x", "rating": 5, "text": "hello"},
            timeout=15,
        )
        assert r.status_code == 401

    def test_create_review_rating_too_high_422(self, client):
        r = client.post(
            f"{API}/admin/reviews",
            json={"author_name": "TEST_BadRating", "rating": 6, "text": "hello"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 422

    def test_create_review_rating_too_low_422(self, client):
        r = client.post(
            f"{API}/admin/reviews",
            json={"author_name": "TEST_BadRating", "rating": 0, "text": "hello"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 422

    def test_create_review_text_too_short_422(self, client):
        r = client.post(
            f"{API}/admin/reviews",
            json={"author_name": "TEST_ShortText", "rating": 5, "text": "hi"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 422

    def test_create_review_success_201(self, client):
        payload = {
            "author_name": "TEST_Author Published",
            "location": "TEST_City",
            "rating": 5,
            "text": "TEST review text published",
            "published": True,
            "featured": False,
        }
        r = client.post(f"{API}/admin/reviews", json=payload, headers=ADMIN_HEADERS, timeout=15)
        assert r.status_code == 201, r.text
        data = r.json()
        assert data["author_name"] == payload["author_name"]
        assert data["rating"] == 5
        assert data["published"] is True
        assert "_id" not in data
        _created["reviews"].append(data["id"])

    def test_create_review_unpublished(self, client):
        payload = {
            "author_name": "TEST_Author Hidden",
            "rating": 4,
            "text": "TEST hidden review text",
            "published": False,
        }
        r = client.post(f"{API}/admin/reviews", json=payload, headers=ADMIN_HEADERS, timeout=15)
        assert r.status_code == 201
        _created["reviews"].append(r.json()["id"])

    def test_unpublished_not_in_public_but_in_admin(self, client):
        public = client.get(f"{API}/reviews", timeout=15).json()
        admin = client.get(f"{API}/admin/reviews", headers=ADMIN_HEADERS, timeout=15).json()
        public_ids = {r["id"] for r in public}
        admin_ids = {r["id"] for r in admin}
        hidden_id = _created["reviews"][1]
        published_id = _created["reviews"][0]
        assert hidden_id not in public_ids
        assert hidden_id in admin_ids
        assert published_id in public_ids
        assert published_id in admin_ids

    def test_patch_review_toggle_publish_and_feature(self, client):
        rid = _created["reviews"][0]
        r = client.patch(
            f"{API}/admin/reviews/{rid}",
            json={"published": False, "featured": True, "text": "TEST updated text"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["published"] is False
        assert data["featured"] is True
        assert data["text"] == "TEST updated text"

        # Verify public list now excludes it
        public_ids = {x["id"] for x in client.get(f"{API}/reviews", timeout=15).json()}
        assert rid not in public_ids

    def test_patch_review_404(self, client):
        r = client.patch(
            f"{API}/admin/reviews/nonexistent-id-99",
            json={"published": True},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert r.status_code == 404

    def test_delete_review_204(self, client):
        # Create + delete a throwaway
        c = client.post(
            f"{API}/admin/reviews",
            json={"author_name": "TEST_DelMe", "rating": 3, "text": "TEST delete me"},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert c.status_code == 201
        rid = c.json()["id"]
        d = client.delete(f"{API}/admin/reviews/{rid}", headers=ADMIN_HEADERS, timeout=15)
        assert d.status_code == 204
        # 404 on subsequent patch
        p = client.patch(
            f"{API}/admin/reviews/{rid}",
            json={"published": False},
            headers=ADMIN_HEADERS,
            timeout=15,
        )
        assert p.status_code == 404
