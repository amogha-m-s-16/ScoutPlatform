import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.email import send_otp_email
from app.core.security import (
    create_access_token,
    generate_otp,
    hash_otp,
    hash_password,
    verify_otp_hash,
    verify_password,
)
from app.db.session import get_db
from app.dependencies.auth import get_current_user
from app.models.otp import OTPVerification
from app.models.user import User
from app.schemas.auth import (
    AuthMessageResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResendOTPRequest,
    ResetPasswordRequest,
    VerifyOTPRequest,
)
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
settings = get_settings()

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


def _serialize_user(user: User) -> UserOut:
    athlete = user.athlete_profile
    return UserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        auth_provider=user.auth_provider,
        is_verified=user.is_verified,
        created_at=user.created_at,
        has_athlete_profile=athlete is not None,
        athlete_username=athlete.username if athlete else None,
    )


def _set_session_cookie(response: Response, user: User) -> None:
    token = create_access_token(subject=user.id, extra_claims={"email": user.email})
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.COOKIE_SECURE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


def _issue_otp(db: Session, email: str, purpose: str, full_name: str | None = None) -> None:
    normalized_email = email.strip().lower()
    now = datetime.now(timezone.utc)

    latest = (
        db.query(OTPVerification)
        .filter(
            OTPVerification.email == normalized_email,
            OTPVerification.purpose == purpose,
            OTPVerification.is_verified.is_(False),
        )
        .order_by(OTPVerification.created_at.desc())
        .first()
    )

    if latest:
        elapsed = (now - latest.created_at).total_seconds()
        if elapsed < settings.OTP_RESEND_COOLDOWN_SECONDS:
            remaining = int(settings.OTP_RESEND_COOLDOWN_SECONDS - elapsed) + 1
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {remaining} seconds before requesting a new code.",
            )
        
        db.query(OTPVerification).filter(
            OTPVerification.email == normalized_email,
            OTPVerification.purpose == purpose,
            OTPVerification.is_verified.is_(False),
        ).update({"is_verified": True})

    otp_code = generate_otp(6)
    otp_record = OTPVerification(
        email=normalized_email,
        purpose=purpose,
        hashed_otp=hash_otp(normalized_email, otp_code, purpose=purpose),
        expires_at=now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES),
        is_verified=False,
        attempt_count=0,
    )
    db.add(otp_record)
    db.commit()

    send_otp_email(
        recipient=normalized_email,
        otp=otp_code,
        purpose=purpose,
        full_name=full_name,
    )


def _verify_otp_record(db: Session, email: str, otp: str, purpose: str) -> OTPVerification:
    normalized_email = email.strip().lower()
    now = datetime.now(timezone.utc)

    record = (
        db.query(OTPVerification)
        .filter(
            OTPVerification.email == normalized_email,
            OTPVerification.purpose == purpose,
            OTPVerification.is_verified.is_(False),
        )
        .order_by(OTPVerification.created_at.desc())
        .first()
    )

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active verification code found. Please request a new one.",
        )

    if record.expires_at < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired. Please request a new one.",
        )

    if record.attempt_count >= settings.OTP_MAX_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum verification attempts exceeded. Please request a new code.",
        )

    if not verify_otp_hash(normalized_email, otp, record.hashed_otp, purpose=purpose):
        record.attempt_count += 1
        db.commit()
        remaining = max(0, settings.OTP_MAX_ATTEMPTS - record.attempt_count)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid verification code. {remaining} attempt(s) remaining.",
        )

    record.is_verified = True
    return record


@router.post("/register", response_model=AuthMessageResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    full_name = payload.full_name.strip()

    existing = db.query(User).filter(User.email == email).first()
    if existing and existing.is_verified:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in instead.",
        )

    if existing and not existing.is_verified:
        existing.full_name = full_name
        existing.hashed_password = hash_password(payload.password)
        existing.auth_provider = "email"
        db.commit()
    else:
        user = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(payload.password),
            auth_provider="email",
            is_verified=False,
        )
        db.add(user)
        db.commit()

    _issue_otp(db, email=email, purpose="signup", full_name=full_name)

    return AuthMessageResponse(
        message="A 6-digit verification code has been sent to your email.",
        email=email,
        requires_verification=True,
    )


@router.post("/verify-otp", response_model=UserOut)
def verify_otp(payload: VerifyOTPRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found. Please register first.",
        )

    _verify_otp_record(db, email=email, otp=payload.otp, purpose="signup")
    user.is_verified = True
    db.commit()
    db.refresh(user)

    _set_session_cookie(response, user)
    return _serialize_user(user)


@router.post("/resend-otp", response_model=AuthMessageResponse)
def resend_otp(payload: ResendOTPRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if payload.purpose == "signup":
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found. Please register first.",
            )
        if user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is already verified. Please log in.",
            )
        _issue_otp(db, email=email, purpose="signup", full_name=user.full_name)
    else:
        if user:
            _issue_otp(db, email=email, purpose="password_reset", full_name=user.full_name)

    return AuthMessageResponse(
        message="A new verification code has been sent if the account is eligible.",
        email=email,
        requires_verification=True,
    )


@router.post("/login", response_model=UserOut)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if user.auth_provider == "google" and not user.hashed_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account uses Google Sign-In. Please continue with Google.",
        )

    if not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before logging in.",
        )

    _set_session_cookie(response, user)
    return _serialize_user(user)


@router.post("/logout", response_model=AuthMessageResponse)
def logout(response: Response):
    response.delete_cookie(
        key=settings.COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
    )
    return AuthMessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.post("/forgot-password", response_model=AuthMessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if user and user.is_verified:
        _issue_otp(db, email=email, purpose="password_reset", full_name=user.full_name)

    return AuthMessageResponse(
        message="If an account exists for that email, a reset code has been sent.",
        email=email,
        requires_verification=True,
    )


@router.post("/reset-password", response_model=AuthMessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code or email.",
        )

    _verify_otp_record(db, email=email, otp=payload.otp, purpose="password_reset")
    user.hashed_password = hash_password(payload.new_password)
    user.is_verified = True
    db.commit()

    return AuthMessageResponse(message="Password updated successfully. You can now log in.")


@router.get("/google/login")
def google_login():
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
        )

    state = secrets.token_urlsafe(32)
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "offline",
        "prompt": "select_account",
    }
    redirect_url = f"{GOOGLE_AUTH_URL}?{urlencode(params)}"
    response = RedirectResponse(url=redirect_url, status_code=status.HTTP_302_FOUND)
    response.set_cookie(
        key="rural_scout_oauth_state",
        value=state,
        httponly=True,
        samesite="lax",
        secure=settings.COOKIE_SECURE,
        max_age=600,
        path="/",
    )
    return response


@router.get("/google/callback")
async def google_callback(
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
    oauth_state: str | None = Cookie(default=None, alias="rural_scout_oauth_state"),
    db: Session = Depends(get_db),
):
    if error or not code:
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/login?error=google_cancelled",
            status_code=status.HTTP_302_FOUND,
        )

    if not state or not oauth_state or not secrets.compare_digest(state, oauth_state):
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/login?error=invalid_oauth_state",
            status_code=status.HTTP_302_FOUND,
        )

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        if token_resp.status_code != 200:
            return RedirectResponse(
                url=f"{settings.FRONTEND_URL}/login?error=google_token_failed",
                status_code=status.HTTP_302_FOUND,
            )

        tokens = token_resp.json()
        access_token = tokens.get("access_token")
        if not access_token:
            return RedirectResponse(
                url=f"{settings.FRONTEND_URL}/login?error=google_token_missing",
                status_code=status.HTTP_302_FOUND,
            )

        userinfo_resp = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if userinfo_resp.status_code != 200:
            return RedirectResponse(
                url=f"{settings.FRONTEND_URL}/login?error=google_userinfo_failed",
                status_code=status.HTTP_302_FOUND,
            )

        userinfo = userinfo_resp.json()

    email = (userinfo.get("email") or "").strip().lower()
    full_name = (userinfo.get("name") or email.split("@")[0] or "Athlete").strip()

    if not email:
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/login?error=google_email_missing",
            status_code=status.HTTP_302_FOUND,
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name=full_name,
            email=email,
            hashed_password=None,
            auth_provider="google",
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        if not user.is_verified:
            user.is_verified = True
        if not user.full_name and full_name:
            user.full_name = full_name
        db.commit()
        db.refresh(user)

    target_path = "/talents" if user.athlete_profile else "/profile/edit"
    redirect_response = RedirectResponse(
        url=f"{settings.FRONTEND_URL}{target_path}",
        status_code=status.HTTP_302_FOUND,
    )
    redirect_response.delete_cookie(key="rural_scout_oauth_state", path="/")
    _set_session_cookie(redirect_response, user)
    return redirect_response
