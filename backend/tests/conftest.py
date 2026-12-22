from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import create_app


@pytest.fixture
def db_file(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[Path]:
    path = tmp_path / "accountable-test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    db.reset_engine()
    yield path
    db.reset_engine()


@pytest.fixture
def client(db_file: Path) -> Iterator[TestClient]:
    application = create_app()
    with TestClient(application) as test_client:
        yield test_client
