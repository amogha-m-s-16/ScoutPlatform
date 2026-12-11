import re
import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.db.session import get_db
from app.dependencies.auth import get_current_user
from app.models.athlete import Athlete
from app.models.user import User
from app.schemas.athlete import (
    AthleteCreateOrUpdate,
    AthleteFiltersOut,
    AthleteListResponse,
    AthleteOut,
)

router = APIRouter(prefix="/api/athletes", tags=["Athletes"])
settings = get_settings()

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug[:60] or "athlete"


def _unique_username(db: Session, base: str, exclude_athlete_id: int | None = None) -> str:
    candidate = _slugify(base)
    if len(candidate) < 3:
        candidate = f"athlete-{candidate}"

    query = db.query(Athlete).filter(Athlete.username == candidate)
    if exclude_athlete_id is not None:
        query = query.filter(Athlete.id != exclude_athlete_id)
    if not query.first():
        return candidate

    for _ in range(10):
        suffix = secrets.token_hex(2)
        next_candidate = f"{candidate[:70]}-{suffix}"
        q = db.query(Athlete).filter(Athlete.username == next_candidate)
        if exclude_athlete_id is not None:
            q = q.filter(Athlete.id != exclude_athlete_id)
        if not q.first():
            return next_candidate

    return f"{candidate[:60]}-{secrets.token_hex(4)}"


def _serialize_athlete(athlete: Athlete) -> AthleteOut:
    return AthleteOut(
        id=athlete.id,
        user_id=athlete.user_id,
        full_name=athlete.user.full_name if athlete.user else athlete.username,
        username=athlete.username,
        talent_category=athlete.talent_category,
        sport=athlete.sport,
        specialization=athlete.specialization,
        location=athlete.location,
        address=athlete.address,
        biography=athlete.biography,
        profile_photo=athlete.profile_photo,
        additional_photos=list(athlete.additional_photos or []),
        achievements=athlete.achievements,
        experience=athlete.experience,
        created_at=athlete.created_at,
        updated_at=athlete.updated_at,
    )


async def _save_image_upload(file: UploadFile, subdir: str) -> str:
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG, and WEBP images are supported.",
        )

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image exceeds maximum size of {settings.MAX_UPLOAD_MB} MB.",
        )

    ext = ALLOWED_IMAGE_TYPES[file.content_type]
    filename = f"{secrets.token_hex(16)}{ext}"
    upload_root = Path(settings.UPLOAD_DIR) / subdir
    upload_root.mkdir(parents=True, exist_ok=True)
    target_path = upload_root / filename
    target_path.write_bytes(content)

    return f"/uploads/{subdir}/{filename}"


@router.get("", response_model=AthleteListResponse)
def list_athletes(
    search: str | None = Query(default=None, max_length=120),
    sport: str | None = Query(default=None, max_length=100),
    talent_category: str | None = Query(default=None, max_length=100),
    location: str | None = Query(default=None, max_length=150),
    db: Session = Depends(get_db),
):
    query = db.query(Athlete).join(User, Athlete.user_id == User.id).options(joinedload(Athlete.user))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(pattern),
                Athlete.sport.ilike(pattern),
                Athlete.talent_category.ilike(pattern),
                Athlete.location.ilike(pattern),
                Athlete.specialization.ilike(pattern),
                Athlete.achievements.ilike(pattern),
            )
        )

    if sport and sport.strip() and sport.strip().lower() != "all":
        query = query.filter(func.lower(Athlete.sport) == sport.strip().lower())

    if talent_category and talent_category.strip() and talent_category.strip().lower() != "all":
        query = query.filter(
            func.lower(Athlete.talent_category) == talent_category.strip().lower()
        )

    if location and location.strip() and location.strip().lower() != "all":
        query = query.filter(Athlete.location.ilike(f"%{location.strip()}%"))

    athletes = query.order_by(Athlete.created_at.desc()).all()

    # Dynamic filter lists from all stored athletes
    sports = sorted(
        {row[0] for row in db.query(Athlete.sport).distinct().all() if row[0]}
    )
    categories = sorted(
        {row[0] for row in db.query(Athlete.talent_category).distinct().all() if row[0]}
    )
    locations = sorted(
        {row[0] for row in db.query(Athlete.location).distinct().all() if row[0]}
    )

    return AthleteListResponse(
        items=[_serialize_athlete(a) for a in athletes],
        total=len(athletes),
        filters=AthleteFiltersOut(
            sports=sports,
            talent_categories=categories,
            locations=locations,
        ),
    )


@router.get("/me", response_model=AthleteOut)
def get_my_athlete_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    athlete = (
        db.query(Athlete)
        .options(joinedload(Athlete.user))
        .filter(Athlete.user_id == current_user.id)
        .first()
    )
    if not athlete:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Athlete profile has not been created yet.",
        )
    return _serialize_athlete(athlete)


@router.put("/me", response_model=AthleteOut)
@router.post("/me", response_model=AthleteOut)
def upsert_my_athlete_profile(
    payload: AthleteCreateOrUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    athlete = db.query(Athlete).filter(Athlete.user_id == current_user.id).first()

    if payload.username:
        requested_slug = _slugify(payload.username)
        conflict = db.query(Athlete).filter(Athlete.username == requested_slug)
        if athlete:
            conflict = conflict.filter(Athlete.id != athlete.id)
        if conflict.first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That profile username is already taken.",
            )
        username = requested_slug
    elif athlete:
        username = athlete.username
    else:
        username = _unique_username(db, current_user.full_name)

    if athlete:
        athlete.username = username
        athlete.talent_category = payload.talent_category.strip()
        athlete.sport = payload.sport.strip()
        athlete.specialization = payload.specialization.strip() if payload.specialization else None
        athlete.location = payload.location.strip()
        athlete.address = payload.address.strip() if payload.address else None
        athlete.biography = payload.biography.strip() if payload.biography else None
        athlete.achievements = payload.achievements.strip() if payload.achievements else None
        athlete.experience = payload.experience.strip() if payload.experience else None
    else:
        athlete = Athlete(
            user_id=current_user.id,
            username=username,
            talent_category=payload.talent_category.strip(),
            sport=payload.sport.strip(),
            specialization=payload.specialization.strip() if payload.specialization else None,
            location=payload.location.strip(),
            address=payload.address.strip() if payload.address else None,
            biography=payload.biography.strip() if payload.biography else None,
            achievements=payload.achievements.strip() if payload.achievements else None,
            experience=payload.experience.strip() if payload.experience else None,
            additional_photos=[],
        )
        db.add(athlete)

    db.commit()
    db.refresh(athlete)
    athlete = (
        db.query(Athlete)
        .options(joinedload(Athlete.user))
        .filter(Athlete.id == athlete.id)
        .first()
    )
    return _serialize_athlete(athlete)


@router.post("/me/photo", response_model=AthleteOut)
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    athlete = (
        db.query(Athlete)
        .options(joinedload(Athlete.user))
        .filter(Athlete.user_id == current_user.id)
        .first()
    )
    if not athlete:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please save your athlete profile details before uploading a photograph.",
        )

    photo_url = await _save_image_upload(file, "profiles")
    athlete.profile_photo = photo_url
    db.commit()
    db.refresh(athlete)
    return _serialize_athlete(athlete)


@router.post("/me/gallery", response_model=AthleteOut)
async def upload_gallery_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    athlete = (
        db.query(Athlete)
        .options(joinedload(Athlete.user))
        .filter(Athlete.user_id == current_user.id)
        .first()
    )
    if not athlete:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please save your athlete profile details before uploading photographs.",
        )

    existing_gallery = list(athlete.additional_photos or [])
    if len(existing_gallery) >= 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum of 8 additional photographs allowed.",
        )

    photo_url = await _save_image_upload(file, "gallery")
    existing_gallery.append(photo_url)
    athlete.additional_photos = existing_gallery
    db.commit()
    db.refresh(athlete)
    return _serialize_athlete(athlete)


@router.delete("/me/gallery", response_model=AthleteOut)
def remove_gallery_photo(
    photo_url: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    athlete = (
        db.query(Athlete)
        .options(joinedload(Athlete.user))
        .filter(Athlete.user_id == current_user.id)
        .first()
    )
    if not athlete:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Athlete profile not found.",
        )

    athlete.additional_photos = [
        item for item in (athlete.additional_photos or []) if item != photo_url
    ]
    db.commit()
    db.refresh(athlete)
    return _serialize_athlete(athlete)


@router.get("/{identifier}", response_model=AthleteOut)
def get_athlete_profile(identifier: str, db: Session = Depends(get_db)):
    query = db.query(Athlete).options(joinedload(Athlete.user))
    if identifier.isdigit():
        athlete = query.filter(
            or_(Athlete.id == int(identifier), Athlete.username == identifier)
        ).first()
    else:
        athlete = query.filter(Athlete.username == identifier.lower()).first()

    if not athlete:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Athlete profile not found.",
        )

    return _serialize_athlete(athlete)
