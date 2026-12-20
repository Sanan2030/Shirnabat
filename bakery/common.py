import json
import secrets
from datetime import datetime, timedelta, timezone

BAKU = timezone(timedelta(hours=4))


class Fault(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def require(ok, message, status=400):
    if not ok:
        raise Fault(message, status)


def now():
    return datetime.now(BAKU).isoformat(timespec="microseconds")


def today():
    return now()[:10]


def key():
    return secrets.token_hex(12)


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def field(data, name, limit=120, optional=False):
    value = data.get(name, "")
    require(isinstance(value, str) and len(value) <= limit, f"{name} sahəsini yoxlayın.")
    require(optional or value.strip(), f"{name} sahəsini doldurun.")
    require("\x00" not in value, "Yanlış simvol.")
    return value.strip()


def number(value, lo=1, hi=1000000):
    require(type(value) is int and lo <= value <= hi, f"{lo}–{hi} aralığında tam ədəd yazın.")
    return value


def valid_date(value):
    try:
        d = datetime.strptime(value, "%Y-%m-%d").date().isoformat()
    except (ValueError, TypeError):
        raise Fault("Tarixi yoxlayın.") from None
    require(d == value and d >= today(), "Keçmiş tarix seçilə bilməz.")
    return d


def audit(db, user, action, target, detail=""):
    db.run("INSERT INTO events VALUES(?,?,?,?,?,?)", key(), user["id"], action, target, now(), detail)


def allow(user, *roles):
    require(user, "Əvvəlcə daxil olun.", 401)
    require(user["role"] in (*roles, "admin"), "Bu əməliyyata icazəniz yoxdur.", 403)
