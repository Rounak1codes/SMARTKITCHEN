"""Loaded by pytest before any test module, so these settings apply before the app
is imported. Tests must never touch the developer's own kitcheniq.db."""
import os
import tempfile
from pathlib import Path

_scratch = Path(tempfile.mkdtemp(prefix="kitcheniq-tests-"))

os.environ["ENVIRONMENT"] = "test"
os.environ["SEED_DEMO_DATA"] = "false"
# The app's own engine (used when a test starts the full app) points at the test
# database too: Postgres in CI, a throwaway SQLite file otherwise.
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{(_scratch / 'app.db').as_posix()}"
