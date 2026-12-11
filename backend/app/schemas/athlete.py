from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class AthleteCreateOrUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=3, max_length=80, pattern=r"^[a-z0-9-]+$")
    talent_category: str = Field(..., min_length=2, max_length=100)
    sport: str = Field(..., min_length=2, max_length=100)
    specialization: str | None = Field(default=None, max_length=150)
    location: str = Field(..., min_length=2, max_length=150)
    address: str | None = Field(default=None, max_length=255)
    biography: str | None = Field(default=None, max_length=3000)
    achievements: str | None = Field(default=None, max_length=3000)
    experience: str | None = Field(default=None, max_length=255)


class AthleteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    full_name: str
    username: str
    talent_category: str
    sport: str
    specialization: str | None = None
    location: str
    address: str | None = None
    biography: str | None = None
    profile_photo: str | None = None
    additional_photos: list[str] = Field(default_factory=list)
    achievements: str | None = None
    experience: str | None = None
    created_at: datetime
    updated_at: datetime


class AthleteFiltersOut(BaseModel):
    sports: list[str]
    talent_categories: list[str]
    locations: list[str]


class AthleteListResponse(BaseModel):
    items: list[AthleteOut]
    total: int
    filters: AthleteFiltersOut
