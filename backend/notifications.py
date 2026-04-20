"""Notification helpers for new bookings.

Both helpers are GRACEFUL: if any required env var is missing, they log a
warning and return without raising, so booking creation never fails because
a notification channel is unconfigured.
"""
import os
import asyncio
import logging

logger = logging.getLogger(__name__)


# ---------- Email (Resend) ----------
async def send_email_notification(subject: str, html: str) -> None:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("SENDER_EMAIL", "").strip()
    recipient = os.environ.get("OWNER_EMAIL", "").strip()

    if not (api_key and sender and recipient):
        logger.warning(
            "Email notification skipped — missing RESEND_API_KEY, SENDER_EMAIL, or OWNER_EMAIL."
        )
        return

    try:
        import resend
        resend.api_key = api_key
        params = {
            "from": sender,
            "to": [recipient],
            "subject": subject,
            "html": html,
        }
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info("Email notification sent: id=%s", result.get("id") if isinstance(result, dict) else result)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Failed to send email notification: %s", exc)


# ---------- SMS (Twilio) ----------
async def send_sms_notification(body: str) -> None:
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    from_number = os.environ.get("TWILIO_FROM_NUMBER", "").strip()
    to_number = os.environ.get("OWNER_PHONE", "").strip()

    if not (sid and token and from_number and to_number):
        logger.warning(
            "SMS notification skipped — missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, or OWNER_PHONE."
        )
        return

    def _send():
        from twilio.rest import Client
        client = Client(sid, token)
        msg = client.messages.create(to=to_number, from_=from_number, body=body)
        return msg.sid

    try:
        msg_sid = await asyncio.to_thread(_send)
        logger.info("SMS notification sent: sid=%s", msg_sid)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Failed to send SMS notification: %s", exc)


# ---------- Convenience wrapper ----------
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
