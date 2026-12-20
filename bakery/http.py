"""WSGI interfeysi. Yerli server və Vercel eyni tətbiqdən istifadə edir."""
import json
import mimetypes
import os
import re
import time
import traceback
from http import HTTPStatus
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import parse_qs

from . import accounts, inventory, orders, views
from .common import Fault, allow, encode, key, require
from .db import transaction

PUBLIC = Path(__file__).resolve().parents[1] / "public"
COMMANDS = {
    "staff": lambda db, user, data: accounts.create(db, data, user),
    "accounts": accounts.change,
    "lots": inventory.receive,
    "orders": orders.place,
    "transition": orders.transition,
    "shift": orders.shift,
}


def route(env):
    path = env.get("PATH_INFO", "/")
    if path in ("/api/service", "/api/service.py"):
        return parse_qs(env.get("QUERY_STRING", "")).get("route", [""])[0]
    if path.startswith("/v1/"):
        return path[4:]
    return path.lstrip("/")


def read_body(env):
    require(env.get("CONTENT_TYPE", "").split(";")[0].strip() == "application/json", "JSON tələb olunur.", 415)
    require(env.get("HTTP_SEC_FETCH_SITE") != "cross-site", "Kənar sorğu rədd edildi.", 403)
    length = env.get("CONTENT_LENGTH")
    require(length and length.isdigit() and int(length) <= 32000, "Sorğunun həcmini yoxlayın.", 413)
    try:
        value = json.loads(env["wsgi.input"].read(int(length)).decode("utf-8"))
    except (ValueError, RecursionError):
        raise Fault("JSON xətası.") from None
    require(isinstance(value, dict), "JSON obyekti tələb olunur.")
    return value


def api(env, path, headers):
    method = env["REQUEST_METHOD"]
    require(path in {"health", "state", "register", "login", "logout", *COMMANDS}, "Ünvan tapılmadı.", 404)
    write = path not in ("health", "state")
    require(method == ("POST" if write else "GET"), "HTTP metodu yanlışdır.", 405)
    data = read_body(env) if write else {}
    cookie = SimpleCookie()
    cookie.load(env.get("HTTP_COOKIE", ""))
    token = cookie["sid"].value if "sid" in cookie else ""
    with transaction(write) as db:
        if path == "health":
            db.one("SELECT 1 AS ok")
            return {"ok": True, "database": "postgresql" if db.postgres else "sqlite"}
        if path == "register":
            return accounts.create(db, data)
        if path in ("login", "logout"):
            db.run("DELETE FROM sessions WHERE digest=?", accounts.digest(token))
            new = accounts.login(db, data) if path == "login" else ""
            secure = "; Secure" if os.getenv("VERCEL") or env.get("wsgi.url_scheme") == "https" else ""
            headers.append(("Set-Cookie", f"sid={new}; Path=/; HttpOnly; SameSite=Lax; Max-Age={43200 if new else 0}{secure}"))
            return {"ok": True}
        user = accounts.current(db, token)
        if path == "state":
            return views.state(db, user)
        require(user, "Hesaba daxil olun.", 401)
        if path == "staff":
            allow(user)
        return COMMANDS[path](db, user, data) or {"ok": True}


def app(env, start_response):
    start = time.monotonic()
    path = route(env)
    request_id = key()[:12]
    status = 200
    headers = [("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff")]
    content_type = "application/json; charset=utf-8"
    try:
        file = path or "index.html"
        if re.fullmatch(r"[\w-]+\.(html|css|js|svg|webp|woff2)", file) and (PUBLIC / file).is_file():
            content_type = mimetypes.guess_type(file)[0] or "application/octet-stream"
            body = (PUBLIC / file).read_bytes()
        else:
            body = encode(api(env, path, headers)).encode()
    except Fault as error:
        status = error.status
        body = encode({"error": str(error), "requestId": request_id}).encode()
    except Exception as error:
        status = 500
        if os.getenv("DEBUG_LOCAL") == "1" and not os.getenv("VERCEL"):
            traceback.print_exc()
        print(encode({"error": type(error).__name__, "requestId": request_id}), flush=True)
        body = encode({"error": "Server və baza bağlantısını yoxlayın.", "requestId": request_id}).encode()
    if status >= 400:
        headers = [h for h in headers if h[0] != "Set-Cookie"]
    headers.extend([("Content-Type", content_type), ("Content-Length", str(len(body)))])
    start_response(f"{status} {HTTPStatus(status).phrase}", headers)
    print(encode({
        "requestId": request_id, "route": path[:60], "method": env["REQUEST_METHOD"],
        "status": status, "ms": round((time.monotonic() - start) * 1000, 1),
    }), flush=True)
    return [body]
