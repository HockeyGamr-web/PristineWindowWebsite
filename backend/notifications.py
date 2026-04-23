"""Notification helpers for bookings — owner AND customer notifications.

All helpers are GRACEFUL: if any required env var is missing, they log a
warning and return without raising, so booking logic never fails because
a notification channel is unconfigured.
"""
import os
import re
import asyncio
import logging
from typing import Optional

logger = logging.getLogger(__name__)


# ---------- Low-level senders ----------
async def _send_email(to_email: str, subject: str, html: str) -> None:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("SENDER_EMAIL", "").strip()
    if not (api_key and sender and to_email):
        logger.warning("Email skipped — missing RESEND_API_KEY, SENDER_EMAIL, or recipient.")
        return
    try:
        import resend
        resend.api_key = api_key
        params = {"from": sender, "to": [to_email], "subject": subject, "html": html}
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info("Email sent to %s: id=%s", to_email, result.get("id") if isinstance(result, dict) else result)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Failed to send email to %s: %s", to_email, exc)


def _normalize_phone(raw: str) -> Optional[str]:
    """Best-effort E.164 normalization. Returns None if not usable."""
    if not raw:
        return None
    digits = re.sub(r"\D", "", raw)
    if not digits:
        return None
    if raw.strip().startswith("+"):
        return "+" + digits
    if len(digits) == 10:
        return "+1" + digits
    if len(digits) == 11 and digits.startswith("1"):
        return "+" + digits
    return None


async def _send_sms(to_phone: str, body: str) -> None:
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    from_number = os.environ.get("TWILIO_FROM_NUMBER", "").strip()
    normalized = _normalize_phone(to_phone or "")
    if not (sid and token and from_number and normalized):
        logger.warning("SMS skipped — missing Twilio env or un-normalizable recipient (%s).", to_phone)
        return

    def _send():
        from twilio.rest import Client
        return Client(sid, token).messages.create(
            to=normalized, from_=from_number, body=body
        ).sid

    try:
        msg_sid = await asyncio.to_thread(_send)
        logger.info("SMS sent to %s: sid=%s", normalized, msg_sid)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Failed to send SMS to %s: %s", normalized, exc)


# ---------- Owner notifications ----------
async def send_email_notification(subject: str, html: str) -> None:
    """Send to OWNER_EMAIL from env."""
    recipient = os.environ.get("OWNER_EMAIL", "").strip()
    await _send_email(recipient, subject, html)


async def send_sms_notification(body: str) -> None:
    """Send to OWNER_PHONE from env."""
    recipient = os.environ.get("OWNER_PHONE", "").strip()
    await _send_sms(recipient, body)


# ---------- Customer notifications ----------
async def send_customer_confirmation(booking: dict) -> None:
    subject = f"Your Pristine cleaning is confirmed — {booking['service_date']}"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="color:#0ea5e9;margin:0 0 12px;">You're on the books!</h2>
      <p style="margin:0 0 16px;color:#475569;">Hi {booking['name']}, we've confirmed your Pristine Window Cleaning appointment:</p>
      <table cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">
        <tr><td style="font-weight:600;width:140px;">Date</td><td>{booking['service_date']}</td></tr>
        <tr style="background:#f8fafc;"><td style="font-weight:600;">Time window</td><td>{booking['time_slot']}</td></tr>
        <tr><td style="font-weight:600;">Address</td><td>{booking['address']}</td></tr>
      </table>
      <p style="margin-top:24px;color:#475569;">Questions? Reply to this email or call us at (505) 412-2300.</p>
      <p style="margin-top:16px;color:#64748b;font-size:12px;">— Pristine Window Cleaning LLC</p>
    </div>
    """
    body = (
        f"Pristine Window Cleaning: your appointment on {booking['service_date']} "
        f"({booking['time_slot']}) is confirmed. Questions? Call (505) 412-2300."
    )
    await asyncio.gather(
        _send_email(booking.get("email", ""), subject, html),
        _send_sms(booking.get("phone", ""), body),
    )


async def send_customer_cancellation(booking: dict, reason: str = "") -> None:
    subject = f"Your Pristine cleaning on {booking['service_date']} has been cancelled"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="color:#0ea5e9;margin:0 0 12px;">Appointment cancelled</h2>
      <p style="margin:0 0 16px;color:#475569;">
        Hi {booking['name']}, we've cancelled your appointment scheduled for {booking['service_date']} ({booking['time_slot']}).
        {('<br/><br/><strong>Reason:</strong> ' + reason) if reason else ''}
      </p>
      <p style="color:#475569;">We'd love to reschedule you. Reply to this email or call (505) 412-2300 and we'll get you on the books.</p>
      <p style="margin-top:16px;color:#64748b;font-size:12px;">— Pristine Window Cleaning LLC</p>
    </div>
    """
    body = (
        f"Pristine Window Cleaning: your {booking['service_date']} appointment was cancelled. "
        f"Call (505) 412-2300 to reschedule."
    )
    await asyncio.gather(
        _send_email(booking.get("email", ""), subject, html),
        _send_sms(booking.get("phone", ""), body),
    )


async def send_review_request(booking: dict, review_url: str) -> None:
    """Ask a customer to leave a Google review after a completed service."""
    if not review_url:
        logger.warning("Review request skipped — google_review_url not set.")
        return
    first_name = (booking.get("name") or "").split(" ")[0] or "there"
    subject = "Loved our work? Would you share a quick review?"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="color:#0ea5e9;margin:0 0 12px;">Thanks for choosing Pristine</h2>
      <p style="margin:0 0 16px;color:#475569;">
        Hi {first_name}, it was a pleasure cleaning your windows at {booking.get('address', 'your home')}.
      </p>
      <p style="margin:0 0 20px;color:#475569;">
        If we earned a pristine finish, would you mind sharing a quick review on Google?
        It takes 30 seconds — and it helps neighbors find us.
      </p>
      <p style="margin:24px 0;">
        <a href="{review_url}"
           style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;
                  padding:14px 28px;border-radius:999px;font-weight:600;">
          ⭐ Leave a Google review
        </a>
      </p>
      <p style="color:#64748b;font-size:13px;">
        If something wasn't perfect, reply to this email or call (505) 412-2300 — we'll make it right.
      </p>
      <p style="margin-top:16px;color:#64748b;font-size:12px;">— Pristine Window Cleaning LLC</p>
    </div>
    """
    body = (
        f"Pristine Window Cleaning: thanks for choosing us, {first_name}! "
        f"If we earned it, we'd love a quick Google review: {review_url}"
    )
    await asyncio.gather(
        _send_email(booking.get("email", ""), subject, html),
        _send_sms(booking.get("phone", ""), body),
    )


# ---------- Formatters for owner notification ----------
def format_booking_email(booking: dict) -> tuple[str, str]:
    subject = f"New booking — {booking['name']} on {booking['service_date']}"
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="color:#0ea5e9;margin:0 0 12px;">New booking request</h2>
      <p style="margin:0 0 16px;color:#475569;">A customer just requested a cleaning.</p>
      <table cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">
        <tr><td style="font-weight:600;width:140px;">Name</td><td>{booking['name']}</td></tr>
        <tr style="background:#f8fafc;"><td style="font-weight:600;">Email</td><td>{booking['email']}</td></tr>
        <tr><td style="font-weight:600;">Phone</td><td>{booking['phone']}</td></tr>
        <tr style="background:#f8fafc;"><td style="font-weight:600;">Address</td><td>{booking['address']}</td></tr>
        <tr><td style="font-weight:600;">Date</td><td>{booking['service_date']}</td></tr>
        <tr style="background:#f8fafc;"><td style="font-weight:600;">Time</td><td>{booking['time_slot']}</td></tr>
        <tr><td style="font-weight:600;vertical-align:top;">Notes</td><td>{booking.get('notes') or '—'}</td></tr>
      </table>
      <p style="margin-top:24px;color:#64748b;font-size:12px;">Pristine Window Cleaning · auto-notification</p>
    </div>
    """
    return subject, html


def format_booking_sms(booking: dict) -> str:
    notes = booking.get("notes") or ""
    return (
        f"Pristine: new booking from {booking['name']} "
        f"({booking['phone']}) on {booking['service_date']} "
        f"{booking['time_slot']} @ {booking['address']}."
        + (f" Note: {notes[:80]}" if notes else "")
    )
