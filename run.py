import os
import secrets
from pathlib import Path
from wsgiref.simple_server import make_server

from bakery.db import transaction
from bakery.http import app

if __name__ == "__main__":
    if not (os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or os.getenv("ADMIN_PASSWORD")):
        if not Path(os.getenv("SQLITE_PATH", "shirnabat.db")).exists():
            os.environ["ADMIN_PASSWORD"] = secrets.token_urlsafe(15)
            print("Yerli administrator üçün ilkin şifrə (indi saxlayın):", os.environ["ADMIN_PASSWORD"])
    with transaction():
        print("Baza hazırdır. http://127.0.0.1:3000")
    with make_server("127.0.0.1", 3000, app) as server:
        server.serve_forever()
