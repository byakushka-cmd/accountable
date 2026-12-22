"""Sample data for a new database and for npm run seed."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import insert

from app import db

ORGANIZATIONS = [
    (
        "Northline Logistics",
        "northline.example",
        "Logistics",
        "Regional freight customer.",
    ),
    ("Harbor and Pine", "harborandpine.example", "Retail", "Home goods chain."),
    (
        "Brightwell Clinics",
        "brightwell.example",
        "Healthcare",
        "Clinic group in three cities.",
    ),
    ("Fieldnote Labs", "fieldnote.example", "Software", "Field research tools."),
    ("Oak and Iron", "oakandiron.example", "Manufacturing", "Plant equipment buyer."),
    ("Cedar Mutual", "cedarmutual.example", "Insurance", "Claims platform evaluation."),
    ("Atlas Freight", "atlasfreight.example", "Logistics", "National TMS rollout."),
    ("Helio Energy", "helioenergy.example", "Energy", "Metering program."),
    ("Marlow Studio", "marlowstudio.example", "Design", "Brand and web work."),
    ("Pinecrest Schools", "pinecrest.example", "Education", "Classroom devices."),
    ("Red Oak Foods", "redoakfoods.example", "Food", "Wholesale portal."),
    ("Lumen Retail", "lumenretail.example", "Retail", "Store systems refresh."),
]

CONTACTS = [
    (
        "Amina Cole",
        "amina.cole@northline.example",
        "555-0101",
        "Ops lead",
        0,
        "customer",
    ),
    ("Jon Hale", "jon.hale@northline.example", "555-0102", "Buyer", 0, "qualified"),
    (
        "Priya Shah",
        "priya.shah@harborandpine.example",
        "555-0103",
        "Store director",
        1,
        "customer",
    ),
    (
        "Leo Martins",
        "leo.martins@harborandpine.example",
        "555-0104",
        "IT manager",
        1,
        "lead",
    ),
    (
        "Sofia Grant",
        "sofia.grant@brightwell.example",
        "555-0105",
        "Clinic manager",
        2,
        "qualified",
    ),
    (
        "Noah Briggs",
        "noah.briggs@brightwell.example",
        "555-0106",
        "Procurement",
        2,
        "lead",
    ),
    (
        "Elena Voss",
        "elena.voss@fieldnote.example",
        "555-0107",
        "Founder",
        3,
        "customer",
    ),
    (
        "Chris Adeyemi",
        "chris.adeyemi@fieldnote.example",
        "555-0108",
        "Engineer",
        3,
        "qualified",
    ),
    (
        "Hannah Berg",
        "hannah.berg@oakandiron.example",
        "555-0109",
        "Plant manager",
        4,
        "customer",
    ),
    ("Owen Clark", "owen.clark@oakandiron.example", "555-0110", "Buyer", 4, "lead"),
    (
        "Maya Singh",
        "maya.singh@cedarmutual.example",
        "555-0111",
        "Claims lead",
        5,
        "qualified",
    ),
    (
        "Peter Walsh",
        "peter.walsh@cedarmutual.example",
        "555-0112",
        "CIO",
        5,
        "customer",
    ),
    (
        "Rita Gomez",
        "rita.gomez@atlasfreight.example",
        "555-0113",
        "VP operations",
        6,
        "customer",
    ),
    (
        "Samir Patel",
        "samir.patel@atlasfreight.example",
        "555-0114",
        "Project lead",
        6,
        "qualified",
    ),
    (
        "Julia Novak",
        "julia.novak@helioenergy.example",
        "555-0115",
        "Program manager",
        7,
        "qualified",
    ),
    ("Ben Ortiz", "ben.ortiz@helioenergy.example", "555-0116", "Analyst", 7, "lead"),
    (
        "Clara Dunn",
        "clara.dunn@marlowstudio.example",
        "555-0117",
        "Studio director",
        8,
        "customer",
    ),
    ("Theo Lane", "theo.lane@marlowstudio.example", "555-0118", "Producer", 8, "lead"),
    (
        "Ivy Chen",
        "ivy.chen@pinecrest.example",
        "555-0119",
        "Superintendent",
        9,
        "customer",
    ),
    (
        "Marcus Bell",
        "marcus.bell@pinecrest.example",
        "555-0120",
        "IT coordinator",
        9,
        "qualified",
    ),
    (
        "Nina Rossi",
        "nina.rossi@redoakfoods.example",
        "555-0121",
        "Sales ops",
        10,
        "customer",
    ),
    ("Felix Ward", "felix.ward@redoakfoods.example", "555-0122", "Buyer", 10, "lead"),
    (
        "Grace Kim",
        "grace.kim@lumenretail.example",
        "555-0123",
        "Retail ops",
        11,
        "qualified",
    ),
    (
        "Hugo Silva",
        "hugo.silva@lumenretail.example",
        "555-0124",
        "Store lead",
        11,
        "lead",
    ),
    ("Dana Brooks", "dana.brooks@northline.example", "555-0125", "Finance", 0, "lead"),
    (
        "Yara Nilsen",
        "yara.nilsen@harborandpine.example",
        "555-0126",
        "Marketing",
        1,
        "qualified",
    ),
    (
        "Colin Hart",
        "colin.hart@atlasfreight.example",
        "555-0127",
        "Fleet lead",
        6,
        "lead",
    ),
    ("Mei Tan", "mei.tan@helioenergy.example", "555-0128", "Engineer", 7, "customer"),
    (
        "Oscar Reed",
        "oscar.reed@oakandiron.example",
        "555-0129",
        "Safety",
        4,
        "qualified",
    ),
    ("Lara Quinn", "lara.quinn@cedarmutual.example", "555-0130", "Analyst", 5, "lead"),
]


def _dt(day: date, hour: int, minute: int = 0) -> datetime:
    local = datetime(day.year, day.month, day.day, hour, minute).astimezone()
    return local.astimezone(UTC).replace(tzinfo=None)


def build(on: date | None = None) -> dict:
    on = on or db.today()
    deals = [
        ("Fleet refresh", 0, 0, "new", 48000, 10, 25, 0),
        ("Holiday POS", 11, 22, "new", 22000, 10, 42, 1),
        ("Yard scanners", 0, 1, "new", 15000, 10, 18, 2),
        ("Clinic tablets", 2, 5, "new", 9000, 10, 33, 3),
        ("Warehouse sensors", 1, 2, "qualified", 36000, 25, 30, 0),
        ("Intake upgrade", 2, 4, "qualified", 18500, 25, -11, 1),
        ("Pilot seats", 3, 6, "qualified", 12000, 40, 18, 2),
        ("Safety radios", 4, 28, "qualified", 8000, 25, 21, 3),
        ("Plant upgrade", 4, 8, "proposal", 95000, 50, 40, 0),
        ("Claims platform", 5, 10, "proposal", 54000, 50, -3, 1),
        ("Store kiosks", 1, 3, "proposal", 27000, 50, 16, 2),
        ("TMS rollout", 6, 12, "negotiation", 120000, 75, 7, 0),
        ("Metering rollout", 7, 14, "negotiation", 67000, 60, 22, 1),
        ("Campus wifi", 9, 19, "negotiation", 31000, 75, 12, 2),
        ("Studio rebrand", 8, 16, "won", 28000, 100, -47, 0),
        ("Classroom devices", 9, 18, "won", 41000, 100, -19, 1),
        ("Wholesale portal", 10, 20, "won", 19500, 100, -64, 2),
        ("Route planner", 0, 0, "won", 33000, 100, -90, 3),
        ("Shelf labels", 11, 23, "won", 14000, 100, -120, 4),
        ("Clinic phones", 2, 4, "won", 11000, 100, -150, 5),
        ("Lab notebooks", 3, 7, "won", 17500, 100, -180, 6),
        ("Invoice portal", 5, 11, "won", 26000, 100, -210, 7),
        ("Depot cameras", 6, 13, "won", 22000, 100, -240, 8),
        ("Meter trial", 7, 27, "won", 9000, 100, -270, 9),
        ("Packaging line", 10, 21, "won", 38000, 100, -300, 10),
        ("Campus expansion", 3, 6, "lost", 15000, 0, -29, 0),
        ("Legacy CRM", 5, 11, "lost", 20000, 0, -80, 1),
        ("Paper forms", 2, 5, "lost", 7000, 0, -140, 2),
        ("Old radios", 4, 9, "lost", 6000, 0, -200, 3),
        ("Pop-up shop", 11, 22, "lost", 5000, 0, -260, 4),
        ("Night shift app", 0, 24, "new", 13000, 10, 50, 4),
        ("Returns desk", 1, 25, "qualified", 16000, 25, 28, 4),
        ("Quote tool", 8, 17, "proposal", 21000, 50, 35, 3),
        ("Fuel cards", 6, 26, "negotiation", 18000, 75, 9, 3),
        ("Spare parts", 4, 8, "new", 11000, 10, 60, 5),
        ("Parent portal", 9, 18, "qualified", 24000, 25, 45, 5),
        ("Cold storage", 10, 20, "proposal", 29000, 50, 20, 4),
        ("Outage map", 7, 15, "new", 12500, 10, 14, 6),
        ("Board pack", 5, 29, "qualified", 9500, 25, 11, 6),
        ("Driver app", 6, 12, "proposal", 33000, 50, 27, 5),
    ]
    activities = []
    descriptions = [
        ("call", "Called about next steps"),
        ("email", "Sent a follow-up email"),
        ("note", "Noted the latest conversation"),
        ("call", "Checked in on timing"),
        ("email", "Shared a revised quote"),
    ]
    for index in range(80):
        kind, text = descriptions[index % len(descriptions)]
        deal_index = index % 40
        contact_index = CONTACTS[deals[deal_index][2]] and deals[deal_index][2]
        day = on - timedelta(days=(index % 40) + 1)
        follow = None
        done = False
        contact_id = contact_index
        deal_id = deal_index
        if index == 0:
            follow = on - timedelta(days=5)
            kind = "call"
            text = "Call Harbor and Pine about sensors"
            contact_id = 2
            deal_id = 4
        elif index == 1:
            follow = on - timedelta(days=2)
            kind = "email"
            text = "Email Cedar Mutual about the claims platform"
            contact_id = 10
            deal_id = 9
        elif index == 2:
            follow = on
            kind = "call"
            text = "Call Atlas Freight about TMS rollout"
            contact_id = 12
            deal_id = 11
        elif index == 3:
            follow = on + timedelta(days=2)
            kind = "email"
            text = "Send Oak and Iron the plant quote"
            contact_id = 8
            deal_id = 8
        elif index == 4:
            follow = on + timedelta(days=5)
            kind = "call"
            text = "Check in with Lumen Retail"
            contact_id = 22
            deal_id = 1
        elif index == 5:
            follow = on + timedelta(days=20)
            text = "Review next quarter pipeline"
            contact_id = 0
            deal_id = 0
        elif index == 6:
            follow = on - timedelta(days=8)
            done = True
            text = "Completed intro call"
        elif index == 7:
            contact_id = 12
            deal_id = 11
            text = "Shared note on Atlas Freight TMS workshop"
            kind = "note"
        elif index % 9 == 0:
            deal_id = None
        elif index % 7 == 0:
            contact_id = None
        activities.append(
            {
                "type": kind,
                "description": f"{text} ({index + 1})",
                "contact_id": contact_id,
                "deal_id": deal_id,
                "happened_at": _dt(day, 9 + (index % 8), (index * 3) % 60),
                "follow_up_date": follow,
                "done": done,
            }
        )
    return {
        "organizations": ORGANIZATIONS,
        "contacts": CONTACTS,
        "deals": deals,
        "activities": activities,
        "on": on,
    }


def load(on: date | None = None) -> None:
    data = build(on)
    now = db.utcnow()
    engine = db.get_engine()
    db.create_tables(engine)
    with engine.begin() as conn:
        org_ids = []
        for name, website, industry, notes in data["organizations"]:
            result = conn.execute(
                insert(db.organizations).values(
                    name=name,
                    website=website,
                    industry=industry,
                    notes=notes,
                    created_at=now,
                    updated_at=now,
                )
            )
            org_ids.append(db._inserted_id(result))
        contact_ids = []
        for name, email, phone, title, org_index, status in data["contacts"]:
            result = conn.execute(
                insert(db.contacts).values(
                    name=name,
                    email=email,
                    phone=phone,
                    job_title=title,
                    organization_id=org_ids[org_index],
                    status=status,
                    created_at=now,
                    updated_at=now,
                )
            )
            contact_ids.append(db._inserted_id(result))
        deal_ids = []
        on_day = data["on"]
        for (
            name,
            org_index,
            contact_index,
            stage,
            value,
            probability,
            offset,
            position,
        ) in data["deals"]:
            result = conn.execute(
                insert(db.deals).values(
                    name=name,
                    organization_id=org_ids[org_index],
                    main_contact_id=contact_ids[contact_index],
                    stage=stage,
                    value=value,
                    probability=probability,
                    close_date=on_day + timedelta(days=offset),
                    position=position,
                    created_at=now,
                    updated_at=now,
                )
            )
            deal_ids.append(db._inserted_id(result))
        for item in data["activities"]:
            conn.execute(
                insert(db.activities).values(
                    type=item["type"],
                    description=item["description"],
                    contact_id=None
                    if item["contact_id"] is None
                    else contact_ids[item["contact_id"]],
                    deal_id=None
                    if item["deal_id"] is None
                    else deal_ids[item["deal_id"]],
                    happened_at=item["happened_at"],
                    follow_up_date=item["follow_up_date"],
                    done=item["done"],
                    created_at=now,
                    updated_at=now,
                )
            )
        history = [
            (11, "proposal", "negotiation", 6),
            (4, "new", "qualified", 10),
            (14, "negotiation", "won", 47),
        ]
        for deal_index, from_stage, to_stage, days_ago in history:
            conn.execute(
                insert(db.stage_changes).values(
                    deal_id=deal_ids[deal_index],
                    from_stage=from_stage,
                    to_stage=to_stage,
                    changed_at=_dt(on_day - timedelta(days=days_ago), 9, 40),
                )
            )


def reset(on: date | None = None) -> dict[str, int]:
    engine = db.get_engine()
    db.create_tables(engine)
    db.wipe(engine)
    load(on)
    return db.counts()


def ensure_sample_data() -> None:
    engine = db.get_engine()
    if db.tables_exist(engine):
        return
    db.create_tables(engine)
    load()


def main() -> None:
    counts = reset()
    print(
        "Sample data loaded: "
        f"{counts['organizations']} organizations, "
        f"{counts['contacts']} contacts, "
        f"{counts['deals']} deals, "
        f"{counts['activities']} activities."
    )


if __name__ == "__main__":
    main()
