"""Only the local Compose service reads its generated credentials from Docker volumes."""
import os
from pathlib import Path
from urllib.parse import quote

if __name__ == "__main__":
    from waitress import serve

    from .http import app

    password = Path("/keys/db/password").read_text().strip()
    os.environ["DATABASE_URL"] = "postgresql://shirnabat:" + quote(password, safe="") + "@db:5432/shirnabat"
    os.environ["ADMIN_PASSWORD"] = Path("/keys/app/password").read_text().strip()
    serve(app, host="0.0.0.0", port=3000, threads=6)
