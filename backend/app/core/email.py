import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger("rural_scout.email")


def send_otp_email(recipient: str, otp: str, purpose: str = "signup", full_name: str | None = None) -> bool:
    """
    Send a one-time verification OTP via SMTP.
    Returns True if sent via SMTP, False if SMTP is not configured (logs to console in dev).
    """
    settings = get_settings()
    greeting = f"Hi {full_name}," if full_name else "Hello,"

    if purpose == "password_reset":
        subject = "Reset your Rural Scout password"
        headline = "Password Reset Verification Code"
        body_intro = "Use the verification code below to reset your Rural Scout account password."
    else:
        subject = "Verify your Rural Scout account"
        headline = "Email Verification Code"
        body_intro = "Welcome to Rural Scout. Enter this one-time code to verify your email address."

    text_body = (
        f"{greeting}\n\n"
        f"{body_intro}\n\n"
        f"Verification Code: {otp}\n\n"
        f"This code expires in {settings.OTP_EXPIRE_MINUTES} minutes. "
        f"If you did not request this, you can safely ignore this email.\n\n"
        f"— Rural Scout"
    )

    html_body = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #111111;">
      <p style="font-size: 13px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #737373; margin: 0 0 12px;">Rural Scout</p>
      <h1 style="font-size: 22px; font-weight: 700; margin: 0 0 12px;">{headline}</h1>
      <p style="font-size: 15px; line-height: 1.6; color: #404040; margin: 0 0 24px;">{greeting}<br/>{body_intro}</p>
      <div style="background: #f5f5f5; border-radius: 14px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 0.28em; color: #000000;">{otp}</span>
      </div>
      <p style="font-size: 13px; color: #737373; margin: 0;">This code expires in {settings.OTP_EXPIRE_MINUTES} minutes. Do not share it with anyone.</p>
    </div>
    """

    if not settings.SMTP_HOST or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(
            "SMTP credentials are not configured. [DEV OTP] email=%s purpose=%s otp=%s",
            recipient,
            purpose,
            otp,
        )
        return False

    msg = EmailMessage()
    sender_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender_email}>"
    msg["To"] = recipient
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
        if settings.SMTP_USE_TLS:
            server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)

    return True
