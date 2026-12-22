import os
import subprocess
from datetime import date, timedelta
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import db
from app.main import create_app
from app.seed import build


def test_new_database_seeds_sample_data(client: TestClient):
    orgs = client.get("/api/organizations").json()
    contacts = client.get("/api/contacts").json()
    deals = client.get("/api/deals").json()
    activities = client.get("/api/activities").json()
    assert len(orgs) == 12
    assert len(contacts) == 30
    assert len(deals) == 40
    assert len(activities) == 80
    assert {row["status"] for row in contacts} == {"lead", "qualified", "customer"}
    assert {row["stage"] for row in deals} == {
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    }
    assert any(row["contact_id"] and row["deal_id"] for row in activities)
    assert any(row["late"] for row in deals)
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["overdue"]
    assert any(item["due_label"] == "Today" for item in dashboard["coming_up"])
    assert any(row["set_by_hand"] for row in deals)
    quarter_start, _ = db.quarter_bounds()
    assert any(
        row["stage"] in {"won", "lost"}
        and row["close_date"] < quarter_start.isoformat()
        for row in deals
    )


def test_seed_command_refuses_without_yes(db_file: Path):
    result = subprocess.run(
        ["node", "scripts/seed.mjs"],
        input="no\n",
        text=True,
        capture_output=True,
        check=False,
        cwd=Path(__file__).resolve().parents[2],
        env={**os.environ, "ACCOUNTABLE_DB": str(db_file)},
    )
    assert result.returncode != 0


def test_seed_command_restores_sample_data(client: TestClient, db_file: Path):
    client.post("/api/organizations", json={"name": "Temporary Seed Org"})
    env = {**os.environ, "ACCOUNTABLE_DB": str(db_file)}
    refused = subprocess.run(
        ["node", "scripts/seed.mjs"],
        input="no\n",
        text=True,
        capture_output=True,
        check=False,
        cwd=Path(__file__).resolve().parents[2],
        env=env,
    )
    assert refused.returncode != 0
    names = [row["name"] for row in client.get("/api/organizations").json()]
    assert "Temporary Seed Org" in names
    restored = subprocess.run(
        ["node", "scripts/seed.mjs"],
        input="yes\n",
        text=True,
        capture_output=True,
        check=False,
        cwd=Path(__file__).resolve().parents[2],
        env=env,
    )
    assert restored.returncode == 0
    db.reset_engine()
    with TestClient(create_app()) as restarted:
        orgs = restarted.get("/api/organizations").json()
        assert len(orgs) == 12
        assert all(row["name"] != "Temporary Seed Org" for row in orgs)


def test_emptied_database_is_not_refilled(client: TestClient, db_file: Path):
    engine = db.get_engine()
    db.wipe(engine)
    db.reset_engine()
    with TestClient(create_app()) as restarted:
        assert restarted.get("/api/organizations").json() == []


def test_reset_endpoint_absent_on_app_database(monkeypatch, tmp_path):
    monkeypatch.setattr(db, "DEFAULT_DB", tmp_path / "accountable.db")
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "accountable.db"))
    monkeypatch.setenv("ACCOUNTABLE_TEST_RESET", "1")
    db.reset_engine()
    application = create_app()
    with TestClient(application) as app_client:
        response = app_client.post("/api/test/reset")
        assert response.status_code == 404
    db.reset_engine()


def test_reset_endpoint_requires_explicit_test_mode(db_file, monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TEST_RESET", raising=False)
    with TestClient(create_app()) as app_client:
        created = app_client.post(
            "/api/organizations", json={"name": "Keep this record"}
        )
        assert created.status_code == 200
        assert app_client.post("/api/test/reset").status_code == 404
        assert (
            app_client.get(f"/api/organizations/{created.json()['id']}").status_code
            == 200
        )

    monkeypatch.setenv("ACCOUNTABLE_TEST_RESET", "1")
    with TestClient(create_app()) as app_client:
        assert app_client.post("/api/test/reset").status_code == 200
        assert all(
            row["name"] != "Keep this record"
            for row in app_client.get("/api/organizations").json()
        )


def test_malformed_text_fields_are_rejected(client):
    response = client.post("/api/organizations", json={"name": 123})
    assert response.status_code == 422
    assert "name" in response.json()["errors"]
    response = client.post("/api/organizations", json={"name": "Valid", "notes": []})
    assert response.status_code == 422
    assert "notes" in response.json()["errors"]


def test_malformed_record_ids_are_rejected(client):
    response = client.post(
        "/api/contacts", json={"name": "Invalid ID", "organization_id": "bad"}
    )
    assert response.status_code == 422
    assert "organization_id" in response.json()["errors"]
    response = client.post(
        "/api/activities", json={"description": "Invalid ID", "contact_id": 2**64}
    )
    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]


def test_record_crud_and_validation(client: TestClient):
    created = client.post("/api/organizations", json={"name": "Northwind Test"})
    assert created.status_code == 200
    org_id = created.json()["id"]
    assert client.get(f"/api/organizations/{org_id}").json()["name"] == "Northwind Test"
    patched = client.patch(
        f"/api/organizations/{org_id}", json={"industry": "Logistics"}
    )
    assert patched.json()["industry"] == "Logistics"

    missing_name = client.post("/api/organizations", json={"name": "  "})
    assert missing_name.status_code == 422

    contact = client.post(
        "/api/contacts",
        json={"name": "Alex Reed", "organization_id": org_id},
    )
    assert contact.status_code == 200
    assert contact.json()["status"] == "lead"
    bad_email = client.post(
        "/api/contacts",
        json={"name": "Bad Email", "organization_id": org_id, "email": "not-an-email"},
    )
    assert bad_email.status_code == 422

    deal_missing = client.post(
        "/api/deals",
        json={"name": "No links", "value": 1000, "close_date": "2026-12-30"},
    )
    assert deal_missing.status_code == 422

    other_org = client.post("/api/organizations", json={"name": "Other Co"}).json()
    other_contact = client.post(
        "/api/contacts",
        json={"name": "Other Person", "organization_id": other_org["id"]},
    ).json()
    wrong_contact = client.post(
        "/api/deals",
        json={
            "name": "Wrong contact",
            "organization_id": org_id,
            "main_contact_id": other_contact["id"],
            "value": 2000,
            "close_date": "2026-12-30",
        },
    )
    assert wrong_contact.status_code == 422

    deal = client.post(
        "/api/deals",
        json={
            "name": "Pilot",
            "organization_id": org_id,
            "main_contact_id": contact.json()["id"],
            "value": 2000,
            "close_date": "2026-12-30",
        },
    )
    assert deal.status_code == 200
    deal_id = deal.json()["id"]
    assert deal.json()["stage"] == "new"
    timeline = client.get(f"/api/deals/{deal_id}").json()["timeline"]
    assert timeline == []

    client.patch(f"/api/deals/{deal_id}", json={"name": "Pilot updated"})
    assert client.get(f"/api/deals/{deal_id}").json()["name"] == "Pilot updated"
    client.delete(f"/api/deals/{deal_id}")
    client.delete(f"/api/contacts/{contact.json()['id']}")
    client.delete(f"/api/organizations/{org_id}")
    assert client.get(f"/api/organizations/{org_id}").status_code == 404


def test_contact_move_requires_new_main_contacts(client: TestClient):
    orgs = client.get("/api/organizations").json()
    contacts = client.get("/api/contacts").json()
    deals = client.get("/api/deals").json()
    deal = next(row for row in deals if row["main_contact_id"])
    contact_id = deal["main_contact_id"]
    new_org = next(org for org in orgs if org["id"] != deal["organization_id"])
    blocked = client.patch(
        f"/api/contacts/{contact_id}", json={"organization_id": new_org["id"]}
    )
    assert blocked.status_code == 409
    replacement = client.post(
        "/api/contacts",
        json={"name": "Replacement Lead", "organization_id": new_org["id"]},
    ).json()
    moved = client.patch(
        f"/api/contacts/{contact_id}",
        json={
            "organization_id": new_org["id"],
            "deal_main_contacts": {
                str(row["id"]): replacement["id"]
                for row in deals
                if row["main_contact_id"] == contact_id
            },
        },
    )
    assert moved.status_code == 200
    assert moved.json()["organization_id"] == new_org["id"]
    _ = contacts


def test_delete_rules_and_previews(client: TestClient):
    orgs = client.get("/api/organizations").json()
    org = orgs[0]
    preview = client.get(f"/api/organizations/{org['id']}/delete-preview").json()
    assert preview["contacts"]
    assert preview["deals"]
    contacts_before = {row["id"] for row in client.get("/api/contacts").json()}
    client.delete(f"/api/organizations/{org['id']}")
    contacts_after = {row["id"] for row in client.get("/api/contacts").json()}
    assert contacts_before - contacts_after

    deals = client.get("/api/deals").json()
    blocked_contact = deals[0]["main_contact_id"]
    blocked = client.delete(f"/api/contacts/{blocked_contact}")
    assert blocked.status_code == 409
    preview = client.get(f"/api/contacts/{blocked_contact}/delete-preview").json()
    assert preview["blocked"] is True
    assert preview["blocking_deals"]

    activities = client.get("/api/activities").json()
    shared = next(row for row in activities if row["contact_id"] and row["deal_id"])
    deal_id = shared["deal_id"]
    preview = client.get(f"/api/deals/{deal_id}/delete-preview").json()
    client.delete(f"/api/deals/{deal_id}")
    remaining = client.get("/api/activities").json()
    kept = next(row for row in remaining if row["id"] == shared["id"])
    assert kept["deal_id"] is None
    assert kept["contact_id"] == shared["contact_id"]
    contact_id = shared["contact_id"]
    blocking = [
        row
        for row in client.get("/api/deals").json()
        if row["main_contact_id"] == contact_id
    ]
    for deal in blocking:
        client.delete(f"/api/deals/{deal['id']}")
    client.delete(f"/api/contacts/{contact_id}")
    leftover = [
        row for row in client.get("/api/activities").json() if row["id"] == shared["id"]
    ]
    assert leftover == []
    _ = preview


def test_stage_probability_and_reopen(client: TestClient):
    deal = next(
        row for row in client.get("/api/deals").json() if row["stage"] == "proposal"
    )
    moved = client.patch(
        f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "position": 0}
    ).json()
    assert moved["stage"] == "negotiation"
    assert moved["probability"] == 75
    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert any(item["kind"] == "stage_change" for item in timeline)

    client.patch(f"/api/deals/{deal['id']}", json={"probability": 40})
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["probability"] == 40
    assert kept["set_by_hand"] is True
    client.patch(
        f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "position": 1}
    )
    still = client.get(f"/api/deals/{deal['id']}").json()
    assert still["probability"] == 40

    both = client.patch(
        f"/api/deals/{deal['id']}", json={"stage": "won", "probability": 90}
    ).json()
    assert both["stage"] == "won"
    assert both["probability"] == 90
    engine = db.get_engine()
    with engine.connect() as conn:
        changes = conn.execute(
            select(func.count())
            .select_from(db.stage_changes)
            .where(db.stage_changes.c.deal_id == deal["id"])
        ).scalar_one()
    assert changes >= 1

    reopened = client.patch(
        f"/api/deals/{deal['id']}", json={"stage": "proposal"}
    ).json()
    assert reopened["stage"] == "proposal"
    assert reopened["probability"] == 50
    assert reopened["close_date"] == both["close_date"]
    client.delete(f"/api/deals/{deal['id']}")
    engine = db.get_engine()
    with engine.connect() as conn:
        leftover = conn.execute(
            select(func.count())
            .select_from(db.stage_changes)
            .where(db.stage_changes.c.deal_id == deal["id"])
        ).scalar_one()
    assert leftover == 0


def test_pipeline_order_and_quarter(client: TestClient):
    board = client.get("/api/pipeline").json()
    assert [column["stage"] for column in board["columns"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    ]
    new_cards = board["columns"][0]["cards"]
    assert new_cards == sorted(new_cards, key=lambda card: card["position"])
    first = new_cards[0]
    second = new_cards[1]
    client.patch(
        f"/api/deals/{second['id']}/move", json={"stage": "new", "position": 0}
    )
    reloaded = client.get("/api/pipeline").json()["columns"][0]["cards"]
    assert reloaded[0]["id"] == second["id"]

    moved = client.patch(
        f"/api/deals/{first['id']}/move", json={"stage": "qualified", "position": 0}
    ).json()
    assert moved["stage"] == "qualified"
    qualified = client.get("/api/pipeline").json()["columns"][1]["cards"]
    assert qualified[0]["id"] == first["id"]

    orgs = client.get("/api/organizations").json()
    contacts = client.get("/api/contacts").json()
    org = orgs[0]
    contact = next(row for row in contacts if row["organization_id"] == org["id"])
    created = client.post(
        "/api/deals",
        json={
            "name": "Column add",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "stage": "proposal",
            "value": 5000,
            "close_date": (date.today() + timedelta(days=10)).isoformat(),
        },
    ).json()
    proposal = client.get("/api/pipeline").json()["columns"][2]["cards"]
    assert proposal[0]["id"] == created["id"]

    won = client.get("/api/pipeline").json()["columns"][4]
    start, end = db.quarter_bounds()
    for card in won["cards"]:
        assert start.isoformat() <= card["close_date"] <= end.isoformat()
    open_value = client.get("/api/pipeline").json()["open_value"]
    dashboard = client.get("/api/dashboard").json()
    assert open_value == dashboard["open_pipeline"]


def test_dashboard_figures_and_follow_ups(client: TestClient):
    dashboard = client.get("/api/dashboard").json()
    deals = client.get("/api/deals").json()
    open_deals = [row for row in deals if row["stage"] in db.OPEN_STAGES]
    assert dashboard["open_pipeline"] == sum(row["value"] for row in open_deals)
    assert dashboard["open_count"] == len(open_deals)
    expected = db.expected_revenue_total(
        [(row["value"], row["probability"]) for row in open_deals]
    )
    assert dashboard["expected_revenue"] == expected
    assert len(dashboard["months"]) == 12
    assert len(dashboard["recent"]) == 10
    assert dashboard["funnel"][0]["stage"] == "new"
    assert dashboard["funnel"][0]["count"] == len(
        [row for row in open_deals if row["stage"] == "new"]
    )
    assert dashboard["funnel"][0]["value"] == sum(
        row["value"] for row in open_deals if row["stage"] == "new"
    )
    assert "expected_revenue" in dashboard["funnel"][0]
    won = [
        row
        for row in deals
        if row["stage"] == "won" and row["close_date"] >= dashboard["months"][0] + "-01"
    ]
    assert dashboard["deals_won"] == len(won)
    assert dashboard["revenue_won"] == sum(row["value"] for row in won)
    assert dashboard["deals_won"] == sum(dashboard["deals_won_by_month"])
    assert dashboard["revenue_won"] == sum(dashboard["revenue_by_month"])
    assert dashboard["overdue"]
    assert dashboard["coming_up"]
    later = [
        row
        for row in client.get("/api/activities").json()
        if row["follow_up_date"]
        and row["follow_up_date"] > (date.today() + timedelta(days=7)).isoformat()
        and not row["done"]
    ]
    shown = {item["id"] for item in dashboard["overdue"] + dashboard["coming_up"]}
    assert all(row["id"] not in shown for row in later)


def test_contact_timeline_rules(client: TestClient):
    deals = client.get("/api/deals").json()
    tms = next(row for row in deals if row["name"] == "TMS rollout")
    contact = client.get(f"/api/contacts/{tms['main_contact_id']}").json()
    labels = [
        item.get("label") or item.get("description") for item in contact["timeline"]
    ]
    assert any(
        item.get("kind") == "stage_change" and item.get("deal_name") == "TMS rollout"
        for item in contact["timeline"]
    )
    shared = next(
        item
        for item in contact["timeline"]
        if item.get("kind") == "activity"
        and "Shared note on Atlas Freight" in (item.get("description") or "")
    )
    assert shared["deal_id"] == tms["id"]
    _ = labels


def test_follow_up_done_rules(client: TestClient):
    activity = client.post(
        "/api/activities",
        json={
            "type": "note",
            "description": "Needs a date",
            "contact_id": client.get("/api/contacts").json()[0]["id"],
            "happened_at": "2026-12-21T10:00:00",
            "done": True,
        },
    )
    assert activity.status_code == 422
    created = client.post(
        "/api/activities",
        json={
            "type": "call",
            "description": "Follow up soon",
            "contact_id": client.get("/api/contacts").json()[0]["id"],
            "happened_at": "2026-12-21T10:00:00",
            "follow_up_date": date.today().isoformat(),
        },
    ).json()
    done = client.patch(f"/api/activities/{created['id']}", json={"done": True}).json()
    assert done["done"] is True
    undone = client.patch(
        f"/api/activities/{created['id']}", json={"done": False}
    ).json()
    assert undone["done"] is False
    neither = client.post(
        "/api/activities",
        json={
            "type": "note",
            "description": "Loose note",
            "happened_at": "2026-12-21T10:00:00",
        },
    )
    assert neither.status_code == 422


def test_late_rule(client: TestClient):
    deals = client.get("/api/deals").json()
    late = next(row for row in deals if row["late"])
    assert late["stage"] in db.OPEN_STAGES
    assert late["days_late"] >= 1
    won = next(row for row in deals if row["stage"] == "won")
    lost = next(row for row in deals if row["stage"] == "lost")
    assert won["late"] is False
    assert lost["late"] is False


def test_restart_keeps_changes(client: TestClient, db_file: Path):
    created = client.post("/api/organizations", json={"name": "Persisted Co"}).json()
    db.reset_engine()
    with TestClient(create_app()) as restarted:
        names = [row["name"] for row in restarted.get("/api/organizations").json()]
        assert "Persisted Co" in names
        assert created["id"]


def test_meta(client: TestClient):
    meta = client.get("/api/meta").json()
    assert meta["today"] == date.today().isoformat()
    assert len(meta["stages"]) == 6
    sample = build()
    assert len(sample["organizations"]) == 12
