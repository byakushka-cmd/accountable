"""FastAPI app and JSON routes."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import Body, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app import db
from app.seed import ensure_sample_data, reset


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.get_engine()
    ensure_sample_data()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="Accountable", lifespan=lifespan)

    @app.exception_handler(db.FieldError)
    async def _field_error(_request: Request, exc: db.FieldError):
        return JSONResponse(status_code=422, content={"errors": exc.errors})

    @app.exception_handler(db.ConflictError)
    async def _conflict(_request: Request, exc: db.ConflictError):
        return JSONResponse(status_code=409, content={"detail": exc.detail})

    @app.exception_handler(db.NotFoundError)
    async def _missing(_request: Request, exc: db.NotFoundError):
        return JSONResponse(status_code=404, content={"detail": exc.detail})

    @app.exception_handler(RequestValidationError)
    async def _validation(_request: Request, exc: RequestValidationError):
        errors = {}
        for item in exc.errors():
            loc = [str(part) for part in item.get("loc", []) if part != "body"]
            field = loc[-1] if loc else "form"
            errors[field] = item.get("msg", "Invalid value")
        return JSONResponse(status_code=422, content={"errors": errors})

    @app.exception_handler(Exception)
    async def _unexpected(_request: Request, _exc: Exception):
        return JSONResponse(status_code=500, content={"detail": "Something went wrong"})

    @app.get("/api/meta")
    def meta():
        return db.meta()

    @app.get("/api/organizations")
    def organizations():
        return db.list_organizations()

    @app.post("/api/organizations")
    def create_organization(payload: dict = Body(...)):
        return db.create_organization(payload)

    @app.get("/api/organizations/{org_id}")
    def organization(org_id: int):
        return db.get_organization(org_id)

    @app.patch("/api/organizations/{org_id}")
    def patch_organization(org_id: int, payload: dict = Body(...)):
        return db.update_organization(org_id, payload)

    @app.get("/api/organizations/{org_id}/delete-preview")
    def organization_preview(org_id: int):
        return db.organization_delete_preview(org_id)

    @app.delete("/api/organizations/{org_id}")
    def remove_organization(org_id: int):
        db.delete_organization(org_id)
        return {"ok": True}

    @app.get("/api/contacts")
    def contacts():
        return db.list_contacts()

    @app.post("/api/contacts")
    def create_contact(payload: dict = Body(...)):
        return db.create_contact(payload)

    @app.get("/api/contacts/{contact_id}")
    def contact(contact_id: int):
        return db.get_contact(contact_id)

    @app.patch("/api/contacts/{contact_id}")
    def patch_contact(contact_id: int, payload: dict = Body(...)):
        return db.update_contact(contact_id, payload)

    @app.get("/api/contacts/{contact_id}/delete-preview")
    def contact_preview(contact_id: int):
        return db.contact_delete_preview(contact_id)

    @app.delete("/api/contacts/{contact_id}")
    def remove_contact(contact_id: int):
        db.delete_contact(contact_id)
        return {"ok": True}

    @app.get("/api/deals")
    def deals():
        return db.list_deals()

    @app.post("/api/deals")
    def create_deal(payload: dict = Body(...)):
        return db.create_deal(payload)

    @app.get("/api/deals/{deal_id}")
    def deal(deal_id: int):
        return db.get_deal(deal_id)

    @app.patch("/api/deals/{deal_id}")
    def patch_deal(deal_id: int, payload: dict = Body(...)):
        return db.update_deal(deal_id, payload)

    @app.patch("/api/deals/{deal_id}/move")
    def move_deal(deal_id: int, payload: dict = Body(...)):
        return db.move_deal(deal_id, payload.get("stage"), payload.get("position", 0))

    @app.get("/api/deals/{deal_id}/delete-preview")
    def deal_preview(deal_id: int):
        return db.deal_delete_preview(deal_id)

    @app.delete("/api/deals/{deal_id}")
    def remove_deal(deal_id: int):
        db.delete_deal(deal_id)
        return {"ok": True}

    @app.get("/api/activities")
    def activities():
        engine = db.get_engine()
        with engine.connect() as conn:
            rows = conn.execute(db.select(db.activities).order_by(db.activities.c.happened_at.desc())).mappings().all()
            return [db._activity_out(row) for row in rows]

    @app.post("/api/activities")
    def create_activity(payload: dict = Body(...)):
        return db.create_activity(payload)

    @app.patch("/api/activities/{activity_id}")
    def patch_activity(activity_id: int, payload: dict = Body(...)):
        return db.update_activity(activity_id, payload)

    @app.delete("/api/activities/{activity_id}")
    def remove_activity(activity_id: int):
        db.delete_activity(activity_id)
        return {"ok": True}

    @app.get("/api/dashboard")
    def dashboard():
        return db.dashboard()

    @app.get("/api/pipeline")
    def pipeline():
        return db.pipeline()

    if not db.is_app_database():
        @app.post("/api/test/reset")
        def test_reset():
            return reset()

    return app


app = create_app()
