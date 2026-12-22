"""SQLite schema, queries and business rules."""

from __future__ import annotations

import os
import re
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    and_,
    create_engine,
    delete,
    event,
    func,
    insert,
    inspect,
    or_,
    select,
    update,
)
from sqlalchemy.engine import Engine

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = ROOT / "data" / "accountable.db"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
STAGE_LABELS = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}
STAGE_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
STATUSES = ("lead", "qualified", "customer")
STATUS_LABELS = {"lead": "Lead", "qualified": "Qualified", "customer": "Customer"}
ACTIVITY_TYPES = ("note", "call", "email")
TYPE_LABELS = {"note": "Note", "call": "Call", "email": "Email"}

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id"), nullable=False),
    Column("status", String, nullable=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint("status in ('lead', 'qualified', 'customer')"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id"), nullable=False),
    Column("main_contact_id", Integer, ForeignKey("contacts.id"), nullable=False),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint(
        "stage in ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost')"
    ),
    CheckConstraint("value >= 0"),
    CheckConstraint("probability >= 0 and probability <= 100"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id")),
    Column("deal_id", Integer, ForeignKey("deals.id")),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint("type in ('note', 'call', 'email')"),
    CheckConstraint("contact_id is not null or deal_id is not null"),
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", Integer, ForeignKey("deals.id"), nullable=False),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", DateTime, nullable=False),
)

_engine: Engine | None = None
_engine_path: str | None = None


class FieldError(Exception):
    def __init__(self, errors: dict[str, str]):
        self.errors = errors


class ConflictError(Exception):
    def __init__(self, detail: str):
        self.detail = detail


class NotFoundError(Exception):
    def __init__(self, detail: str):
        self.detail = detail


def today() -> date:
    return date.today()


def _inserted_id(result) -> int:
    key = result.inserted_primary_key
    if key is None or key[0] is None:
        raise RuntimeError("Insert did not return an id")
    return int(key[0])


def utcnow() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def db_path() -> Path:
    raw = os.environ.get("ACCOUNTABLE_DB")
    if raw:
        return Path(raw)
    return DEFAULT_DB


def is_app_database(path: Path | None = None) -> bool:
    target = (path or db_path()).resolve()
    return target == DEFAULT_DB.resolve()


def get_engine() -> Engine:
    global _engine, _engine_path
    path = db_path()
    key = (
        str(path.resolve()) if path.parent.exists() or path.is_absolute() else str(path)
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    key = str(path.resolve())
    if _engine is None or _engine_path != key:
        if _engine is not None:
            _engine.dispose()
        engine = create_engine(f"sqlite:///{path}", future=True)

        @event.listens_for(engine, "connect")
        def _fk(dbapi_connection, _record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        _engine = engine
        _engine_path = key
    return _engine


def reset_engine() -> None:
    global _engine, _engine_path
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _engine_path = None


def tables_exist(engine: Engine | None = None) -> bool:
    engine = engine or get_engine()
    return inspect(engine).has_table("organizations")


def create_tables(engine: Engine | None = None) -> None:
    metadata.create_all(engine or get_engine())


def wipe(engine: Engine | None = None) -> None:
    engine = engine or get_engine()
    with engine.begin() as conn:
        conn.execute(delete(stage_changes))
        conn.execute(delete(activities))
        conn.execute(delete(deals))
        conn.execute(delete(contacts))
        conn.execute(delete(organizations))


def half_up_percent(total_value_times_probability: int) -> int:
    return (total_value_times_probability + 50) // 100


def expected_revenue(value: int, probability: int) -> int:
    return half_up_percent(value * probability)


def expected_revenue_total(rows: list[tuple[int, int]]) -> int:
    return half_up_percent(sum(value * probability for value, probability in rows))


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def days_late(stage: str, close: date, on: date | None = None) -> int | None:
    on = on or today()
    if is_open(stage) and close < on:
        return (on - close).days
    return None


def quarter_bounds(on: date | None = None) -> tuple[date, date]:
    on = on or today()
    start_month = ((on.month - 1) // 3) * 3 + 1
    start = date(on.year, start_month, 1)
    if start_month == 10:
        end = date(on.year, 12, 31)
    else:
        end = date(on.year, start_month + 3, 1) - timedelta(days=1)
    return start, end


def month_keys(on: date | None = None) -> list[tuple[int, int]]:
    on = on or today()
    year, month = on.year, on.month
    keys: list[tuple[int, int]] = []
    for _ in range(12):
        keys.append((year, month))
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    keys.reverse()
    return keys


def month_label(year: int, month: int) -> str:
    return f"{year:04d}-{month:02d}"


def _trim(value: str | None, field: str = "form") -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise FieldError({field: "Enter text"})
    text = value.strip()
    return text or None


def _require_name(value: str | None, field: str = "name") -> str:
    name = _trim(value, field)
    if not name:
        raise FieldError({field: "Enter a name"})
    return name


def _record_id(value, field: str, message: str = "Choose a valid record") -> int:
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        raise FieldError({field: message})
    try:
        identifier = int(value)
    except ValueError as exc:
        raise FieldError({field: message}) from exc
    if not 0 < identifier <= 2**63 - 1:
        raise FieldError({field: message})
    return identifier


def _replacement_ids(payload: dict) -> dict[int, int]:
    raw = payload.get("deal_main_contacts") or {}
    if not isinstance(raw, dict):
        raise FieldError({"deal_main_contacts": "Choose valid replacement contacts"})
    replacements = {}
    for key, value in raw.items():
        if not value:
            continue
        replacements[_record_id(key, "deal_main_contacts")] = _record_id(
            value, "deal_main_contacts"
        )
    return replacements


def _parse_date(value, field: str) -> date:
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if not value:
        raise FieldError({field: "Enter a date"})
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError as exc:
        raise FieldError({field: "Enter a date as 2026-12-21"}) from exc


def _parse_datetime(value, field: str) -> datetime:
    if isinstance(value, datetime):
        return value.replace(tzinfo=None)
    if not value:
        raise FieldError({field: "Enter a date and time"})
    text = str(value).replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError as exc:
        raise FieldError({field: "Enter a date and time"}) from exc
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=datetime.now().astimezone().tzinfo)
    return parsed.astimezone(UTC).replace(tzinfo=None)


def _iso_date(value: date | None) -> str | None:
    return value.isoformat() if value else None


def _iso_dt(value: datetime | None) -> str | None:
    if value is None:
        return None
    return value.replace(microsecond=0).isoformat() + "Z"


def _row(mapping) -> dict:
    return dict(mapping)


def _org_out(row) -> dict:
    data = _row(row)
    data["created_at"] = _iso_dt(data["created_at"])
    data["updated_at"] = _iso_dt(data["updated_at"])
    return data


def _contact_out(row, organization_name: str | None = None) -> dict:
    data = _row(row)
    data["created_at"] = _iso_dt(data["created_at"])
    data["updated_at"] = _iso_dt(data["updated_at"])
    data["status_label"] = STATUS_LABELS[data["status"]]
    if organization_name is not None:
        data["organization_name"] = organization_name
    return data


def _deal_out(
    row, organization_name: str | None = None, contact_name: str | None = None
) -> dict:
    data = _row(row)
    close = data["close_date"]
    if isinstance(close, str):
        close = date.fromisoformat(close)
        data["close_date"] = close
    late_days = days_late(data["stage"], close)
    data["close_date"] = _iso_date(close)
    data["created_at"] = _iso_dt(data["created_at"])
    data["updated_at"] = _iso_dt(data["updated_at"])
    data["stage_label"] = STAGE_LABELS[data["stage"]]
    data["expected_revenue"] = expected_revenue(data["value"], data["probability"])
    data["late"] = late_days is not None
    data["days_late"] = late_days
    data["set_by_hand"] = data["probability"] != STAGE_PROBABILITY[data["stage"]]
    if organization_name is not None:
        data["organization_name"] = organization_name
    if contact_name is not None:
        data["main_contact_name"] = contact_name
    return data


def _activity_out(row) -> dict:
    data = _row(row)
    follow = data["follow_up_date"]
    if isinstance(follow, str):
        follow = date.fromisoformat(follow)
    data["follow_up_date"] = _iso_date(follow)
    data["happened_at"] = _iso_dt(data["happened_at"])
    data["created_at"] = _iso_dt(data["created_at"])
    data["updated_at"] = _iso_dt(data["updated_at"])
    data["done"] = bool(data["done"])
    data["type_label"] = TYPE_LABELS[data["type"]]
    return data


def _get_org(conn, org_id: int):
    row = (
        conn.execute(select(organizations).where(organizations.c.id == org_id))
        .mappings()
        .first()
    )
    if not row:
        raise NotFoundError("Organization not found")
    return row


def _get_contact(conn, contact_id: int):
    row = (
        conn.execute(select(contacts).where(contacts.c.id == contact_id))
        .mappings()
        .first()
    )
    if not row:
        raise NotFoundError("Contact not found")
    return row


def _get_deal(conn, deal_id: int):
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
    if not row:
        raise NotFoundError("Deal not found")
    return row


def _get_activity(conn, activity_id: int):
    row = (
        conn.execute(select(activities).where(activities.c.id == activity_id))
        .mappings()
        .first()
    )
    if not row:
        raise NotFoundError("Activity not found")
    return row


def _next_top_position(conn, stage: str) -> int:
    conn.execute(
        update(deals)
        .where(deals.c.stage == stage)
        .values(position=deals.c.position + 1)
    )
    return 0


def _renumber(conn, stage: str, ordered_ids: list[int]) -> None:
    for index, deal_id in enumerate(ordered_ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=index))


def _stage_ids(conn, stage: str) -> list[int]:
    rows = conn.execute(
        select(deals.c.id)
        .where(deals.c.stage == stage)
        .order_by(deals.c.position, deals.c.id)
    ).all()
    return [row[0] for row in rows]


def change_stage(
    conn,
    deal_id: int,
    new_stage: str,
    probability: int | None = None,
    close_date: date | None = None,
) -> None:
    deal = _get_deal(conn, deal_id)
    if new_stage not in STAGES:
        raise FieldError({"stage": "Choose a stage"})
    now = utcnow()
    values: dict = {"updated_at": now}
    if new_stage != deal["stage"]:
        values["stage"] = new_stage
        values["probability"] = (
            STAGE_PROBABILITY[new_stage] if probability is None else probability
        )
        if new_stage in ("won", "lost"):
            existing_close = deal["close_date"]
            if isinstance(existing_close, str):
                existing_close = date.fromisoformat(existing_close)
            if close_date is None and existing_close is None:
                values["close_date"] = today()
        conn.execute(
            insert(stage_changes).values(
                deal_id=deal_id,
                from_stage=deal["stage"],
                to_stage=new_stage,
                changed_at=now,
            )
        )
        old_ids = [item for item in _stage_ids(conn, deal["stage"]) if item != deal_id]
        _renumber(conn, deal["stage"], old_ids)
        values["position"] = _next_top_position(conn, new_stage)
    elif probability is not None:
        values["probability"] = probability
    if close_date is not None:
        values["close_date"] = close_date
    if probability is not None and new_stage != deal["stage"]:
        values["probability"] = probability
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))


def _validate_email(email: str | None) -> str | None:
    email = _trim(email, "email")
    if email and not EMAIL_RE.match(email):
        raise FieldError({"email": "Enter an email address"})
    return email


def _validate_status(status: str | None, default: str = "lead") -> str:
    value = status or default
    if value not in STATUSES:
        raise FieldError({"status": "Choose Lead, Qualified or Customer"})
    return value


def _validate_stage(stage: str | None, default: str = "new") -> str:
    value = stage or default
    if value not in STAGES:
        raise FieldError({"stage": "Choose a stage"})
    return value


def _validate_type(activity_type: str | None) -> str:
    value = activity_type or "note"
    if value not in ACTIVITY_TYPES:
        raise FieldError({"type": "Choose Note, Call or Email"})
    return value


def _contact_belongs(conn, contact_id: int, organization_id: int) -> None:
    contact = _get_contact(conn, contact_id)
    if contact["organization_id"] != organization_id:
        raise FieldError({"main_contact_id": "Choose a contact from this organization"})


def list_organizations() -> list[dict]:
    engine = get_engine()
    with engine.connect() as conn:
        orgs = (
            conn.execute(
                select(organizations).order_by(organizations.c.name, organizations.c.id)
            )
            .mappings()
            .all()
        )
        result = []
        for org in orgs:
            contact_count = conn.execute(
                select(func.count())
                .select_from(contacts)
                .where(contacts.c.organization_id == org["id"])
            ).scalar_one()
            open_deals = (
                conn.execute(
                    select(deals).where(
                        and_(
                            deals.c.organization_id == org["id"],
                            deals.c.stage.in_(OPEN_STAGES),
                        )
                    )
                )
                .mappings()
                .all()
            )
            item = _org_out(org)
            item["contact_count"] = contact_count
            item["open_deal_count"] = len(open_deals)
            item["open_value"] = sum(deal["value"] for deal in open_deals)
            result.append(item)
        return result


def get_organization(org_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        org = _org_out(_get_org(conn, org_id))
        org_contacts = (
            conn.execute(
                select(contacts)
                .where(contacts.c.organization_id == org_id)
                .order_by(contacts.c.name)
            )
            .mappings()
            .all()
        )
        org_deals = (
            conn.execute(
                select(deals, contacts.c.name.label("main_contact_name"))
                .join(contacts, contacts.c.id == deals.c.main_contact_id)
                .where(deals.c.organization_id == org_id)
                .order_by(deals.c.close_date, deals.c.id)
            )
            .mappings()
            .all()
        )
        org["contacts"] = [_contact_out(row, org["name"]) for row in org_contacts]
        org["deals"] = [
            _deal_out(row, org["name"], row["main_contact_name"]) for row in org_deals
        ]
        return org


def create_organization(payload: dict) -> dict:
    name = _require_name(payload.get("name"))
    now = utcnow()
    engine = get_engine()
    with engine.begin() as conn:
        result = conn.execute(
            insert(organizations).values(
                name=name,
                website=_trim(payload.get("website"), "website"),
                industry=_trim(payload.get("industry"), "industry"),
                notes=_trim(payload.get("notes"), "notes"),
                created_at=now,
                updated_at=now,
            )
        )
        org_id = _inserted_id(result)
    return get_organization(org_id)


def update_organization(org_id: int, payload: dict) -> dict:
    engine = get_engine()
    with engine.begin() as conn:
        current = _get_org(conn, org_id)
        values = {"updated_at": utcnow()}
        if "name" in payload:
            values["name"] = _require_name(payload.get("name"))
        if "website" in payload:
            values["website"] = _trim(payload.get("website"), "website")
        if "industry" in payload:
            values["industry"] = _trim(payload.get("industry"), "industry")
        if "notes" in payload:
            values["notes"] = _trim(payload.get("notes"), "notes")
        conn.execute(
            update(organizations).where(organizations.c.id == org_id).values(**values)
        )
        _ = current
    return get_organization(org_id)


def _activity_preview_for_links(
    conn, contact_ids: list[int], deal_ids: list[int]
) -> list[dict]:
    clauses = []
    if contact_ids:
        clauses.append(activities.c.contact_id.in_(contact_ids))
    if deal_ids:
        clauses.append(activities.c.deal_id.in_(deal_ids))
    if not clauses:
        return []
    rows = conn.execute(select(activities).where(or_(*clauses))).mappings().all()
    going = []
    for row in rows:
        remaining_contact = (
            row["contact_id"] if row["contact_id"] not in contact_ids else None
        )
        remaining_deal = row["deal_id"] if row["deal_id"] not in deal_ids else None
        if remaining_contact is None and remaining_deal is None:
            going.append(_activity_out(row))
    return going


def organization_delete_preview(org_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        org = _get_org(conn, org_id)
        org_contacts = (
            conn.execute(select(contacts).where(contacts.c.organization_id == org_id))
            .mappings()
            .all()
        )
        org_deals = (
            conn.execute(select(deals).where(deals.c.organization_id == org_id))
            .mappings()
            .all()
        )
        contact_ids = [row["id"] for row in org_contacts]
        deal_ids = [row["id"] for row in org_deals]
        gone_activities = _activity_preview_for_links(conn, contact_ids, deal_ids)
        return {
            "blocked": False,
            "record": {"id": org["id"], "name": org["name"]},
            "contacts": [
                {"id": row["id"], "name": row["name"]} for row in org_contacts
            ],
            "deals": [{"id": row["id"], "name": row["name"]} for row in org_deals],
            "activities": [
                {"id": row["id"], "name": row["description"]} for row in gone_activities
            ],
            "blocking_deals": [],
        }


def _unlink_activities(
    conn, contact_ids: list[int] | None = None, deal_ids: list[int] | None = None
) -> None:
    contact_ids = contact_ids or []
    deal_ids = deal_ids or []
    clauses = []
    if contact_ids:
        clauses.append(activities.c.contact_id.in_(contact_ids))
    if deal_ids:
        clauses.append(activities.c.deal_id.in_(deal_ids))
    if not clauses:
        return
    rows = conn.execute(select(activities).where(or_(*clauses))).mappings().all()
    for row in rows:
        new_contact = None if row["contact_id"] in contact_ids else row["contact_id"]
        new_deal = None if row["deal_id"] in deal_ids else row["deal_id"]
        if new_contact is None and new_deal is None:
            conn.execute(delete(activities).where(activities.c.id == row["id"]))
        else:
            conn.execute(
                update(activities)
                .where(activities.c.id == row["id"])
                .values(contact_id=new_contact, deal_id=new_deal, updated_at=utcnow())
            )


def delete_organization(org_id: int) -> None:
    engine = get_engine()
    with engine.begin() as conn:
        _get_org(conn, org_id)
        org_contacts = conn.execute(
            select(contacts.c.id).where(contacts.c.organization_id == org_id)
        ).all()
        org_deals = conn.execute(
            select(deals.c.id).where(deals.c.organization_id == org_id)
        ).all()
        contact_ids = [row[0] for row in org_contacts]
        deal_ids = [row[0] for row in org_deals]
        _unlink_activities(conn, contact_ids, deal_ids)
        if deal_ids:
            conn.execute(
                delete(stage_changes).where(stage_changes.c.deal_id.in_(deal_ids))
            )
            conn.execute(delete(deals).where(deals.c.id.in_(deal_ids)))
        if contact_ids:
            conn.execute(delete(contacts).where(contacts.c.id.in_(contact_ids)))
        conn.execute(delete(organizations).where(organizations.c.id == org_id))


def list_contacts() -> list[dict]:
    engine = get_engine()
    with engine.connect() as conn:
        rows = (
            conn.execute(
                select(contacts, organizations.c.name.label("organization_name"))
                .join(organizations, organizations.c.id == contacts.c.organization_id)
                .order_by(contacts.c.name, contacts.c.id)
            )
            .mappings()
            .all()
        )
        return [_contact_out(row, row["organization_name"]) for row in rows]


def _contact_timeline(conn, contact_id: int) -> list[dict]:
    shared_deal_ids = [
        row[0]
        for row in conn.execute(
            select(activities.c.deal_id).where(
                and_(
                    activities.c.contact_id == contact_id,
                    activities.c.deal_id.is_not(None),
                )
            )
        ).all()
    ]
    main_deal_ids = [
        row[0]
        for row in conn.execute(
            select(deals.c.id).where(deals.c.main_contact_id == contact_id)
        ).all()
    ]
    link_match = activities.c.contact_id == contact_id
    if shared_deal_ids:
        link_match = or_(link_match, activities.c.deal_id.in_(shared_deal_ids))
    activity_rows = conn.execute(select(activities).where(link_match)).mappings().all()
    stage_deal_ids = list({*shared_deal_ids, *main_deal_ids})
    change_rows = []
    if stage_deal_ids:
        change_rows = (
            conn.execute(
                select(stage_changes, deals.c.name.label("deal_name"))
                .join(deals, deals.c.id == stage_changes.c.deal_id)
                .where(stage_changes.c.deal_id.in_(stage_deal_ids))
            )
            .mappings()
            .all()
        )
    items = []
    seen_activities = set()
    for row in activity_rows:
        if row["id"] in seen_activities:
            continue
        seen_activities.add(row["id"])
        item = _activity_out(row)
        item["kind"] = "activity"
        item["at"] = item["happened_at"]
        items.append(item)
    for row in change_rows:
        items.append(
            {
                "kind": "stage_change",
                "id": row["id"],
                "deal_id": row["deal_id"],
                "deal_name": row["deal_name"],
                "from_stage": row["from_stage"],
                "to_stage": row["to_stage"],
                "from_stage_label": STAGE_LABELS[row["from_stage"]],
                "to_stage_label": STAGE_LABELS[row["to_stage"]],
                "changed_at": _iso_dt(row["changed_at"]),
                "at": _iso_dt(row["changed_at"]),
                "label": f"Moved from {STAGE_LABELS[row['from_stage']]} to {STAGE_LABELS[row['to_stage']]}",
            }
        )
    items.sort(key=lambda item: (item["at"] or "", item["id"]), reverse=True)
    return items


def get_contact(contact_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        contact = _get_contact(conn, contact_id)
        org = _get_org(conn, contact["organization_id"])
        data = _contact_out(contact, org["name"])
        data["organization"] = _org_out(org)
        deal_rows = (
            conn.execute(
                select(deals, organizations.c.name.label("organization_name"))
                .join(organizations, organizations.c.id == deals.c.organization_id)
                .where(deals.c.main_contact_id == contact_id)
                .order_by(deals.c.close_date)
            )
            .mappings()
            .all()
        )
        data["deals"] = [
            _deal_out(row, row["organization_name"], contact["name"])
            for row in deal_rows
        ]
        data["timeline"] = _contact_timeline(conn, contact_id)
        return data


def create_contact(payload: dict) -> dict:
    name = _require_name(payload.get("name"))
    email = _validate_email(payload.get("email"))
    status = _validate_status(payload.get("status"), "lead")
    org_id = _record_id(
        payload.get("organization_id"), "organization_id", "Choose an organization"
    )
    now = utcnow()
    engine = get_engine()
    with engine.begin() as conn:
        _get_org(conn, org_id)
        result = conn.execute(
            insert(contacts).values(
                name=name,
                email=email,
                phone=_trim(payload.get("phone"), "phone"),
                job_title=_trim(payload.get("job_title"), "job_title"),
                organization_id=org_id,
                status=status,
                created_at=now,
                updated_at=now,
            )
        )
        contact_id = _inserted_id(result)
    return get_contact(contact_id)


def update_contact(contact_id: int, payload: dict) -> dict:
    engine = get_engine()
    with engine.begin() as conn:
        current = _get_contact(conn, contact_id)
        values = {"updated_at": utcnow()}
        if "name" in payload:
            values["name"] = _require_name(payload.get("name"))
        if "email" in payload:
            values["email"] = _validate_email(payload.get("email"))
        if "phone" in payload:
            values["phone"] = _trim(payload.get("phone"), "phone")
        if "job_title" in payload:
            values["job_title"] = _trim(payload.get("job_title"), "job_title")
        if "status" in payload:
            values["status"] = _validate_status(
                payload.get("status"), current["status"]
            )
        new_org = _record_id(
            payload.get("organization_id", current["organization_id"]),
            "organization_id",
            "Choose an organization",
        )
        if new_org != current["organization_id"]:
            _get_org(conn, new_org)
            owned = (
                conn.execute(select(deals).where(deals.c.main_contact_id == contact_id))
                .mappings()
                .all()
            )
            replacements = _replacement_ids(payload)
            missing = [deal for deal in owned if deal["id"] not in replacements]
            if missing:
                names = ", ".join(deal["name"] for deal in missing)
                raise ConflictError(
                    f"Give a new main contact from the new organization for: {names}"
                )
            for deal in owned:
                replacement_id = replacements[deal["id"]]
                if replacement_id == contact_id:
                    raise FieldError(
                        {
                            "deal_main_contacts": "Choose a different main contact from the new organization"
                        }
                    )
                replacement = _get_contact(conn, replacement_id)
                if replacement["organization_id"] != new_org:
                    raise FieldError(
                        {
                            "deal_main_contacts": "Each new main contact must belong to the new organization"
                        }
                    )
                conn.execute(
                    update(deals)
                    .where(deals.c.id == deal["id"])
                    .values(main_contact_id=replacement_id, updated_at=utcnow())
                )
            values["organization_id"] = new_org
        elif "organization_id" in payload:
            _get_org(conn, new_org)
            values["organization_id"] = new_org
        conn.execute(
            update(contacts).where(contacts.c.id == contact_id).values(**values)
        )
    return get_contact(contact_id)


def contact_delete_preview(contact_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        contact = _get_contact(conn, contact_id)
        blocking = (
            conn.execute(select(deals).where(deals.c.main_contact_id == contact_id))
            .mappings()
            .all()
        )
        gone_activities = _activity_preview_for_links(conn, [contact_id], [])
        return {
            "blocked": bool(blocking),
            "record": {"id": contact["id"], "name": contact["name"]},
            "contacts": [],
            "deals": [],
            "activities": [
                {"id": row["id"], "name": row["description"]} for row in gone_activities
            ],
            "blocking_deals": [
                {"id": row["id"], "name": row["name"]} for row in blocking
            ],
        }


def delete_contact(contact_id: int) -> None:
    preview = contact_delete_preview(contact_id)
    if preview["blocked"]:
        names = ", ".join(deal["name"] for deal in preview["blocking_deals"])
        raise ConflictError(
            f"{preview['record']['name']} is the main contact on {names}. Give those deals another main contact, or delete them, first."
        )
    engine = get_engine()
    with engine.begin() as conn:
        _get_contact(conn, contact_id)
        _unlink_activities(conn, [contact_id], [])
        conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def list_deals() -> list[dict]:
    engine = get_engine()
    with engine.connect() as conn:
        rows = (
            conn.execute(
                select(
                    deals,
                    organizations.c.name.label("organization_name"),
                    contacts.c.name.label("main_contact_name"),
                )
                .join(organizations, organizations.c.id == deals.c.organization_id)
                .join(contacts, contacts.c.id == deals.c.main_contact_id)
                .order_by(deals.c.close_date, deals.c.id)
            )
            .mappings()
            .all()
        )
        return [
            _deal_out(row, row["organization_name"], row["main_contact_name"])
            for row in rows
        ]


def _deal_timeline(conn, deal_id: int) -> list[dict]:
    activity_rows = (
        conn.execute(select(activities).where(activities.c.deal_id == deal_id))
        .mappings()
        .all()
    )
    change_rows = (
        conn.execute(select(stage_changes).where(stage_changes.c.deal_id == deal_id))
        .mappings()
        .all()
    )
    deal = _get_deal(conn, deal_id)
    items = []
    for row in activity_rows:
        item = _activity_out(row)
        item["kind"] = "activity"
        item["at"] = item["happened_at"]
        items.append(item)
    for row in change_rows:
        items.append(
            {
                "kind": "stage_change",
                "id": row["id"],
                "deal_id": deal_id,
                "deal_name": deal["name"],
                "from_stage": row["from_stage"],
                "to_stage": row["to_stage"],
                "from_stage_label": STAGE_LABELS[row["from_stage"]],
                "to_stage_label": STAGE_LABELS[row["to_stage"]],
                "changed_at": _iso_dt(row["changed_at"]),
                "at": _iso_dt(row["changed_at"]),
                "label": f"Moved from {STAGE_LABELS[row['from_stage']]} to {STAGE_LABELS[row['to_stage']]}",
            }
        )
    items.sort(key=lambda item: (item["at"] or "", item["id"]), reverse=True)
    return items


def get_deal(deal_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        deal = _get_deal(conn, deal_id)
        org = _get_org(conn, deal["organization_id"])
        contact = _get_contact(conn, deal["main_contact_id"])
        data = _deal_out(deal, org["name"], contact["name"])
        data["organization"] = _org_out(org)
        data["main_contact"] = _contact_out(contact, org["name"])
        data["timeline"] = _deal_timeline(conn, deal_id)
        return data


def _deal_fields(conn, payload: dict, current: dict | None = None) -> dict:
    creating = current is None
    name = _require_name(
        payload.get("name") if creating or "name" in payload else current["name"]
    )
    org_id = (
        payload.get("organization_id")
        if creating or "organization_id" in payload
        else current["organization_id"]
    )
    contact_id = (
        payload.get("main_contact_id")
        if creating or "main_contact_id" in payload
        else current["main_contact_id"]
    )
    org_id = _record_id(org_id, "organization_id", "Choose an organization")
    contact_id = _record_id(contact_id, "main_contact_id", "Choose a main contact")
    _get_org(conn, org_id)
    _contact_belongs(conn, contact_id, org_id)
    stage = _validate_stage(
        payload.get("stage") if creating or "stage" in payload else current["stage"]
    )
    if creating or "value" in payload:
        raw_value = payload.get("value")
        if raw_value is None or raw_value == "":
            raise FieldError({"value": "Enter a value"})
        try:
            value = int(raw_value)
        except (TypeError, ValueError, OverflowError) as exc:
            raise FieldError({"value": "Enter a whole number of dollars"}) from exc
        if value < 0:
            raise FieldError({"value": "Value cannot be negative"})
        if value > 2**63 - 1:
            raise FieldError({"value": "Value is too large"})
    else:
        value = current["value"]
    close_raw = (
        payload.get("close_date")
        if creating or "close_date" in payload
        else current["close_date"]
    )
    close = _parse_date(close_raw, "close_date")
    probability = None
    raw_probability = payload.get("probability")
    if (
        "probability" in payload
        and raw_probability is not None
        and raw_probability != ""
    ):
        try:
            probability = int(raw_probability)
        except (TypeError, ValueError, OverflowError) as exc:
            raise FieldError(
                {"probability": "Enter a probability from 0 to 100"}
            ) from exc
        if probability < 0 or probability > 100:
            raise FieldError({"probability": "Enter a probability from 0 to 100"})
    elif creating:
        probability = STAGE_PROBABILITY[stage]
    return {
        "name": name,
        "organization_id": org_id,
        "main_contact_id": contact_id,
        "stage": stage,
        "value": value,
        "close_date": close,
        "probability": probability,
    }


def create_deal(payload: dict) -> dict:
    now = utcnow()
    engine = get_engine()
    with engine.begin() as conn:
        fields = _deal_fields(conn, payload)
        position = _next_top_position(conn, fields["stage"])
        result = conn.execute(
            insert(deals).values(
                name=fields["name"],
                organization_id=fields["organization_id"],
                main_contact_id=fields["main_contact_id"],
                stage=fields["stage"],
                value=fields["value"],
                probability=fields["probability"],
                close_date=fields["close_date"],
                position=position,
                created_at=now,
                updated_at=now,
            )
        )
        deal_id = _inserted_id(result)
    return get_deal(deal_id)


def update_deal(deal_id: int, payload: dict) -> dict:
    engine = get_engine()
    with engine.begin() as conn:
        current = _get_deal(conn, deal_id)
        fields = _deal_fields(conn, payload, current)
        conn.execute(
            update(deals)
            .where(deals.c.id == deal_id)
            .values(
                name=fields["name"],
                organization_id=fields["organization_id"],
                main_contact_id=fields["main_contact_id"],
                value=fields["value"],
                updated_at=utcnow(),
            )
        )
        stage_changed = fields["stage"] != current["stage"]
        probability = fields["probability"]
        close_date = fields["close_date"]
        if stage_changed:
            change_stage(conn, deal_id, fields["stage"], probability, close_date)
        else:
            values = {"close_date": close_date, "updated_at": utcnow()}
            if probability is not None:
                values["probability"] = probability
            conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(deal_id)


def move_deal(deal_id: int, stage: str | None, position: int) -> dict:
    if stage not in STAGES:
        raise FieldError({"stage": "Choose a stage"})
    engine = get_engine()
    with engine.begin() as conn:
        deal = _get_deal(conn, deal_id)
        if stage != deal["stage"]:
            change_stage(conn, deal_id, stage)
        visible_ids = _visible_stage_ids(conn, stage)
        if deal_id in visible_ids:
            visible_ids.remove(deal_id)
        index = max(0, min(int(position), len(visible_ids)))
        visible_ids.insert(index, deal_id)
        hidden = [item for item in _stage_ids(conn, stage) if item not in visible_ids]
        _renumber(conn, stage, visible_ids + hidden)
        conn.execute(
            update(deals).where(deals.c.id == deal_id).values(updated_at=utcnow())
        )
    return get_deal(deal_id)


def _visible_stage_ids(conn, stage: str) -> list[int]:
    rows = (
        conn.execute(
            select(deals)
            .where(deals.c.stage == stage)
            .order_by(deals.c.position, deals.c.id)
        )
        .mappings()
        .all()
    )
    if stage not in ("won", "lost"):
        return [row["id"] for row in rows]
    start, end = quarter_bounds()
    visible = []
    for row in rows:
        close = row["close_date"]
        if isinstance(close, str):
            close = date.fromisoformat(close)
        if start <= close <= end:
            visible.append(row["id"])
    return visible


def deal_delete_preview(deal_id: int) -> dict:
    engine = get_engine()
    with engine.connect() as conn:
        deal = _get_deal(conn, deal_id)
        gone_activities = _activity_preview_for_links(conn, [], [deal_id])
        changes = (
            conn.execute(
                select(stage_changes).where(stage_changes.c.deal_id == deal_id)
            )
            .mappings()
            .all()
        )
        return {
            "blocked": False,
            "record": {"id": deal["id"], "name": deal["name"]},
            "contacts": [],
            "deals": [],
            "activities": [
                {"id": row["id"], "name": row["description"]} for row in gone_activities
            ],
            "stage_changes": len(changes),
            "blocking_deals": [],
        }


def delete_deal(deal_id: int) -> None:
    engine = get_engine()
    with engine.begin() as conn:
        deal = _get_deal(conn, deal_id)
        _unlink_activities(conn, [], [deal_id])
        conn.execute(delete(stage_changes).where(stage_changes.c.deal_id == deal_id))
        conn.execute(delete(deals).where(deals.c.id == deal_id))
        remaining = [item for item in _stage_ids(conn, deal["stage"])]
        _renumber(conn, deal["stage"], remaining)


def _validate_activity_links(
    conn, contact_id, deal_id
) -> tuple[int | None, int | None]:
    contact_id = _record_id(contact_id, "contact_id") if contact_id else None
    deal_id = _record_id(deal_id, "deal_id") if deal_id else None
    if contact_id is None and deal_id is None:
        raise FieldError({"contact_id": "Link a contact, a deal, or both"})
    if contact_id:
        _get_contact(conn, contact_id)
    if deal_id:
        _get_deal(conn, deal_id)
    return contact_id, deal_id


def create_activity(payload: dict) -> dict:
    description = _trim(payload.get("description"), "description")
    if not description:
        raise FieldError({"description": "Enter a description"})
    activity_type = _validate_type(payload.get("type"))
    happened = _parse_datetime(
        payload.get("happened_at") or utcnow().isoformat(), "happened_at"
    )
    follow = payload.get("follow_up_date")
    follow_date = _parse_date(follow, "follow_up_date") if follow else None
    done = bool(payload.get("done")) if follow_date else False
    if payload.get("done") and not follow_date:
        raise FieldError({"done": "A follow-up date is needed to mark this done"})
    now = utcnow()
    engine = get_engine()
    with engine.begin() as conn:
        contact_id, deal_id = _validate_activity_links(
            conn, payload.get("contact_id"), payload.get("deal_id")
        )
        result = conn.execute(
            insert(activities).values(
                type=activity_type,
                description=description,
                contact_id=contact_id,
                deal_id=deal_id,
                happened_at=happened,
                follow_up_date=follow_date,
                done=done,
                created_at=now,
                updated_at=now,
            )
        )
        activity_id = _inserted_id(result)
        return _activity_out(_get_activity(conn, activity_id))


def update_activity(activity_id: int, payload: dict) -> dict:
    engine = get_engine()
    with engine.begin() as conn:
        current = _get_activity(conn, activity_id)
        values = {"updated_at": utcnow()}
        if "type" in payload:
            values["type"] = _validate_type(payload.get("type"))
        if "description" in payload:
            description = _trim(payload.get("description"), "description")
            if not description:
                raise FieldError({"description": "Enter a description"})
            values["description"] = description
        contact_id = (
            payload["contact_id"] if "contact_id" in payload else current["contact_id"]
        )
        deal_id = payload["deal_id"] if "deal_id" in payload else current["deal_id"]
        contact_id, deal_id = _validate_activity_links(conn, contact_id, deal_id)
        values["contact_id"] = contact_id
        values["deal_id"] = deal_id
        if "happened_at" in payload:
            values["happened_at"] = _parse_datetime(
                payload.get("happened_at"), "happened_at"
            )
        follow = current["follow_up_date"]
        if "follow_up_date" in payload:
            follow = payload.get("follow_up_date")
            values["follow_up_date"] = (
                _parse_date(follow, "follow_up_date") if follow else None
            )
            follow = values["follow_up_date"]
        if "done" in payload:
            if payload.get("done") and not follow:
                raise FieldError(
                    {"done": "A follow-up date is needed to mark this done"}
                )
            values["done"] = bool(payload.get("done")) if follow else False
        elif not follow:
            values["done"] = False
        conn.execute(
            update(activities).where(activities.c.id == activity_id).values(**values)
        )
        return _activity_out(_get_activity(conn, activity_id))


def delete_activity(activity_id: int) -> None:
    engine = get_engine()
    with engine.begin() as conn:
        _get_activity(conn, activity_id)
        conn.execute(delete(activities).where(activities.c.id == activity_id))


def pipeline() -> dict:
    engine = get_engine()
    on = today()
    start, end = quarter_bounds(on)
    with engine.connect() as conn:
        rows = (
            conn.execute(
                select(
                    deals,
                    organizations.c.name.label("organization_name"),
                    contacts.c.name.label("main_contact_name"),
                )
                .join(organizations, organizations.c.id == deals.c.organization_id)
                .join(contacts, contacts.c.id == deals.c.main_contact_id)
                .order_by(deals.c.position, deals.c.id)
            )
            .mappings()
            .all()
        )
    columns = []
    open_rows = []
    for stage in STAGES:
        cards = []
        for row in rows:
            if row["stage"] != stage:
                continue
            close = row["close_date"]
            if isinstance(close, str):
                close = date.fromisoformat(close)
            if stage in ("won", "lost") and not (start <= close <= end):
                continue
            cards.append(
                _deal_out(row, row["organization_name"], row["main_contact_name"])
            )
        value = sum(card["value"] for card in cards)
        expected = expected_revenue_total(
            [(card["value"], card["probability"]) for card in cards]
        )
        columns.append(
            {
                "stage": stage,
                "label": STAGE_LABELS[stage],
                "cards": cards,
                "count": len(cards),
                "value": value,
                "expected_revenue": expected,
                "this_quarter": stage in ("won", "lost"),
            }
        )
        if stage in OPEN_STAGES:
            open_rows.extend(cards)
    return {
        "today": on.isoformat(),
        "quarter_start": start.isoformat(),
        "quarter_end": end.isoformat(),
        "open_value": sum(card["value"] for card in open_rows),
        "open_count": len(open_rows),
        "expected_revenue": expected_revenue_total(
            [(card["value"], card["probability"]) for card in open_rows]
        ),
        "columns": columns,
    }


def _follow_up_state(follow: date, done: bool, on: date) -> str | None:
    if done or follow is None:
        return None
    if follow < on:
        return "overdue"
    if follow <= on + timedelta(days=7):
        return "coming_up"
    return None


def dashboard() -> dict:
    engine = get_engine()
    on = today()
    months = month_keys(on)
    month_index = {
        month_label(year, month): i for i, (year, month) in enumerate(months)
    }
    won_counts = [0] * 12
    won_revenue = [0] * 12
    with engine.connect() as conn:
        deal_rows = conn.execute(select(deals)).mappings().all()
        activity_rows = conn.execute(select(activities)).mappings().all()
        change_rows = (
            conn.execute(
                select(stage_changes, deals.c.name.label("deal_name")).join(
                    deals, deals.c.id == stage_changes.c.deal_id
                )
            )
            .mappings()
            .all()
        )
        contact_names = {
            row["id"]: row["name"]
            for row in conn.execute(select(contacts.c.id, contacts.c.name))
            .mappings()
            .all()
        }
        deal_names = {row["id"]: row["name"] for row in deal_rows}

    open_deals = [row for row in deal_rows if is_open(row["stage"])]
    for row in deal_rows:
        if row["stage"] != "won":
            continue
        close = row["close_date"]
        if isinstance(close, str):
            close = date.fromisoformat(close)
        key = month_label(close.year, close.month)
        if key in month_index:
            won_counts[month_index[key]] += 1
            won_revenue[month_index[key]] += row["value"]

    funnel = []
    for stage in OPEN_STAGES:
        stage_deals = [row for row in open_deals if row["stage"] == stage]
        funnel.append(
            {
                "stage": stage,
                "label": STAGE_LABELS[stage],
                "value": sum(row["value"] for row in stage_deals),
                "count": len(stage_deals),
                "expected_revenue": expected_revenue_total(
                    [(row["value"], row["probability"]) for row in stage_deals]
                ),
            }
        )

    recent = []
    for row in activity_rows:
        recent.append(
            {
                "kind": "activity",
                "id": row["id"],
                "at": _iso_dt(row["happened_at"]),
                "text": f"{TYPE_LABELS[row['type']]}: {row['description']}",
                "contact_id": row["contact_id"],
                "deal_id": row["deal_id"],
            }
        )
    for row in change_rows:
        recent.append(
            {
                "kind": "stage_change",
                "id": row["id"],
                "at": _iso_dt(row["changed_at"]),
                "text": f"Moved {row['deal_name']} from {STAGE_LABELS[row['from_stage']]} to {STAGE_LABELS[row['to_stage']]}",
                "deal_id": row["deal_id"],
            }
        )
    recent.sort(key=lambda item: (item["at"] or "", item["id"]), reverse=True)

    overdue = []
    coming = []
    for row in activity_rows:
        follow = row["follow_up_date"]
        if isinstance(follow, str):
            follow = date.fromisoformat(follow)
        state = _follow_up_state(follow, bool(row["done"]), on) if follow else None
        if not state:
            continue
        item = _activity_out(row)
        item["state"] = state
        item["contact_name"] = contact_names.get(row["contact_id"])
        item["deal_name"] = deal_names.get(row["deal_id"])
        item["due_label"] = "Today" if follow == on else follow.isoformat()
        if state == "overdue":
            overdue.append(item)
        else:
            coming.append(item)
    overdue.sort(key=lambda item: item["follow_up_date"])
    coming.sort(key=lambda item: item["follow_up_date"])

    return {
        "today": on.isoformat(),
        "open_pipeline": sum(row["value"] for row in open_deals),
        "open_count": len(open_deals),
        "expected_revenue": expected_revenue_total(
            [(row["value"], row["probability"]) for row in open_deals]
        ),
        "revenue_won": sum(won_revenue),
        "deals_won": sum(won_counts),
        "months": [month_label(year, month) for year, month in months],
        "revenue_by_month": won_revenue,
        "deals_won_by_month": won_counts,
        "funnel": funnel,
        "recent": recent[:10],
        "overdue": overdue,
        "coming_up": coming,
    }


def meta() -> dict:
    return {
        "today": today().isoformat(),
        "stages": [
            {
                "key": stage,
                "label": STAGE_LABELS[stage],
                "probability": STAGE_PROBABILITY[stage],
            }
            for stage in STAGES
        ],
    }


def counts() -> dict[str, int]:
    engine = get_engine()
    with engine.connect() as conn:
        return {
            "organizations": conn.execute(
                select(func.count()).select_from(organizations)
            ).scalar_one(),
            "contacts": conn.execute(
                select(func.count()).select_from(contacts)
            ).scalar_one(),
            "deals": conn.execute(select(func.count()).select_from(deals)).scalar_one(),
            "activities": conn.execute(
                select(func.count()).select_from(activities)
            ).scalar_one(),
        }
