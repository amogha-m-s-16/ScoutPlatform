from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    auth_provider: str
    is_verified: bool
    created_at: datetime
    has_athlete_profile: bool = False
    athlete_username: str | None = None
