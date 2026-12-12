import logging

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.athlete import Athlete
from app.models.user import User

logger = logging.getLogger("rural_scout.seed")

SEED_ATHLETES = [
    {
        "full_name": "Arjun Verma",
        "email": "arjun.verma@ruralscout.demo",
        "username": "arjun-verma",
        "talent_category": "Midfielder",
        "sport": "Football",
        "specialization": "Box-to-Box Central Midfielder",
        "location": "Mandya, Karnataka",
        "address": "K.R. Pet Taluk Ground, Mandya District",
        "biography": "Started playing barefoot on village mud grounds at age 11. Known for vision, stamina, and dead-ball delivery across 90 minutes.",
        "achievements": "Best Player — Mandya District U-19 Cup (2025)\nState Sub-Junior Semifinalist (2024)",
        "experience": "5 years district & state amateur leagues",
        "profile_photo": "/signin.png",
        "additional_photos": ["/success1.png"],
    },
    {
        "full_name": "Kavya Gowda",
        "email": "kavya.gowda@ruralscout.demo",
        "username": "kavya-gowda",
        "talent_category": "Sprinter",
        "sport": "Athletics",
        "specialization": "100m & 200m Track Sprint",
        "location": "Hassan, Karnataka",
        "address": "Belur Rural Athletics Track, Hassan",
        "biography": "Trains daily at 5:30 AM on a 200m clay oval before college. Consistently clocks sub-12.1s in 100m district meets.",
        "achievements": "Gold Medal — 100m & 200m Rural Inter-District Meet (2025)\nPersonal Best: 11.94s (100m)",
        "experience": "4 years state & university track circuit",
        "profile_photo": "/success1.png",
        "additional_photos": [],
    },
    {
        "full_name": "Rohan Naik",
        "email": "rohan.naik@ruralscout.demo",
        "username": "rohan-naik",
        "talent_category": "Fast Bowler",
        "sport": "Cricket",
        "specialization": "Right-Arm Fast Seam & Swing",
        "location": "Udupi, Karnataka",
        "address": "Karkala Taluk Cricket Ground, Udupi",
        "biography": "Generates sharp seam movement off the pitch with consistent speeds above 132 km/h in local red-ball tournaments.",
        "achievements": "28 wickets in 9 matches — Coastal Zone U-19 League\nPlayer of the Series — Udupi Open Cup (2025)",
        "experience": "6 years club & zonal cricket",
        "profile_photo": "/success2.png",
        "additional_photos": [],
    },
    {
        "full_name": "Meera Patil",
        "email": "meera.patil@ruralscout.demo",
        "username": "meera-patil",
        "talent_category": "Raider",
        "sport": "Kabaddi",
        "specialization": "Left-Side Raider & Escape Specialist",
        "location": "Belagavi, Karnataka",
        "address": "Gokak Village Akhada, Belagavi District",
        "biography": "Agile raider raised in a traditional akhada with explosive toe-touch speed and strong defensive ankle holds.",
        "achievements": "Top Raider (112 raid points) — North Karnataka Rural Championship\nState Camp Shortlist (2025)",
        "experience": "5 years rural mat & mud kabaddi",
        "profile_photo": "/success3.png",
        "additional_photos": [],
    },
    {
        "full_name": "Vikram Rathod",
        "email": "vikram.rathod@ruralscout.demo",
        "username": "vikram-rathod",
        "talent_category": "Long Distance Runner",
        "sport": "Athletics",
        "specialization": "5000m & Half Marathon",
        "location": "Kalaburagi, Karnataka",
        "address": "Sedam Road Endurance Group, Kalaburagi",
        "biography": "Endurance runner building aerobic capacity on rural hill roads. Focused on breaking into national cross-country qualifiers.",
        "achievements": "1st Place — Kalaburagi 10K Open (30:48)\nTop 5 — State Cross Country Finals (2025)",
        "experience": "4 years road & track endurance",
        "profile_photo": "/success1.png",
        "additional_photos": [],
    },
    {
        "full_name": "Ananya Deshmukh",
        "email": "ananya.deshmukh@ruralscout.demo",
        "username": "ananya-deshmukh",
        "talent_category": "Striker",
        "sport": "Football",
        "specialization": "Center Forward & Finisher",
        "location": "Satara, Maharashtra",
        "address": "Karad Rural Football Collective, Satara",
        "biography": "Clinical two-footed striker leading her district side with 19 goals across the last two regional seasons.",
        "achievements": "Golden Boot — Western Rural Women's Cup (2025)\n19 goals in 14 official district matches",
        "experience": "4 years district & state women's football",
        "profile_photo": "/success2.png",
        "additional_photos": [],
    },
]


def seed_athletes_if_empty(db: Session) -> int:
    """Seed initial rural athletes into PostgreSQL only when the athletes table is empty."""
    existing_count = db.query(Athlete).count()
    if existing_count > 0:
        return 0

    inserted = 0
    default_pw_hash = hash_password("RuralScoutDemo123!")

    for entry in SEED_ATHLETES:
        user = db.query(User).filter(User.email == entry["email"]).first()
        if not user:
            user = User(
                full_name=entry["full_name"],
                email=entry["email"],
                hashed_password=default_pw_hash,
                auth_provider="email",
                is_verified=True,
            )
            db.add(user)
            db.flush()

        athlete = Athlete(
            user_id=user.id,
            username=entry["username"],
            talent_category=entry["talent_category"],
            sport=entry["sport"],
            specialization=entry["specialization"],
            location=entry["location"],
            address=entry["address"],
            biography=entry["biography"],
            achievements=entry["achievements"],
            experience=entry["experience"],
            profile_photo=entry["profile_photo"],
            additional_photos=entry["additional_photos"],
        )
        db.add(athlete)
        inserted += 1

    db.commit()
    logger.info("Seeded %d initial athlete profiles into PostgreSQL.", inserted)
    return inserted


if __name__ == "__main__":
    db = SessionLocal()
    try:
        count = seed_athletes_if_empty(db)
        print(f"Seeded {count} athlete(s).")
    finally:
        db.close()
