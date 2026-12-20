"""Hesablar, giriş və rol yoxlaması üçün sessiya."""
import hashlib
import hmac
import re
import secrets
import time

from .common import allow, audit, field, key, require

ROLES = {"customer", "cashier", "baker", "warehouse", "courier", "admin"}


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    raw = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000)
    return salt + "." + raw.hex()


def phone(data):
    value = re.sub(r"[\s()-]", "", field(data, "phone", 25))
    require(re.fullmatch(r"(?:\+994|0)\d{9}", value), "Nömrəni +994501234567 formasında yazın.")
    return value


def create(db, data, actor=None, bootstrap=False):
    role = "customer"
    if actor:
        allow(actor)
        role = field(data, "role")
        require(role in ROLES - {"admin"}, "Rolu yoxlayın.")
    elif bootstrap:
        role = "admin"
    name = field(data, "name", 75)
    email = field(data, "email", 160).lower()
    pattern = r"[^@\s]+@gmail\.com" if role == "customer" else r"[^@\s]+@[^@\s]+\.[^@\s]+"
    require(re.fullmatch(pattern, email), "E-poçtu yoxlayın. Müştəri üçün Gmail tələb olunur.")
    password = field(data, "password", 128)
    require(len(password) >= 10, "Şifrə ən azı 10 simvol olmalıdır.")
    tel = "" if bootstrap else phone(data)
    require(not db.one("SELECT id FROM users WHERE email=?", email), "Bu e-poçt istifadə olunur.", 409)
    uid = key()
    db.run(
        "INSERT INTO users(id,email,name,phone,password,role) VALUES(?,?,?,?,?,?)",
        uid, email, name, tel, password_hash(password), role,
    )
    audit(db, actor or {"id": uid}, "account.created", uid, role)
    return {"id": uid}


def login(db, data):
    email = field(data, "email", 160).lower()
    raw = field(data, "password", 128)
    ts = int(time.time())
    db.run("DELETE FROM failures WHERE since<=?", ts - 600)
    bad = db.one("SELECT attempts FROM failures WHERE email=?", email)
    require(not bad or bad["attempts"] < 5, "Çox sayda cəhd. 10 dəqiqə sonra yoxlayın.", 429)
    row = db.one("SELECT * FROM users WHERE email=?", email)
    saved = row["password"] if row else "0" * 32 + "." + "0" * 64
    matches = hmac.compare_digest(password_hash(raw, saved.split(".")[0]), saved)
    if not row or not matches or not row["active"]:
        db.run("INSERT INTO failures VALUES(?,1,?) ON CONFLICT(email) DO UPDATE SET attempts=failures.attempts+1", email, ts)
        if row:
            audit(db, row, "login.failed", row["id"])
        return None
    db.run("DELETE FROM failures WHERE email=?", email)
    token = secrets.token_urlsafe(32)
    db.run("DELETE FROM sessions WHERE expires<=?", int(time.time()))
    db.run("INSERT INTO sessions VALUES(?,?,?)", digest(token), row["id"], int(time.time()) + 43200)
    audit(db, row, "login", row["id"])
    return token


def current(db, token):
    if token:
        return db.one(
            "SELECT u.id,u.name,u.email,u.phone,u.role,u.points FROM users u JOIN sessions s ON u.id=s.uid "
            "WHERE s.digest=? AND u.active=1 AND s.expires>?", digest(token), int(time.time()),
        )


def change(db, actor, data):
    allow(actor)
    uid = field(data, "id")
    row = db.one("SELECT role FROM users WHERE id=?", uid)
    require(row and row["role"] != "admin", "Hesabı dəyişmək olmur.")
    role = field(data, "role")
    require(role in ROLES - {"admin"} and type(data.get("active")) is bool, "Rol və aktivliyi yoxlayın.")
    require((role == "customer") == (row["role"] == "customer"), "Müştəri və işçi hesabları ayrıdır.")
    if not data["active"] or role != row["role"]:
        busy = db.one("SELECT id FROM orders WHERE courier=? AND stage IN ('claimed','road')", uid)
        shift = db.one("SELECT id FROM shifts WHERE uid=? AND closed IS NULL", uid)
        require(not db.one("SELECT id FROM orders WHERE baker=? AND stage='preparing'", uid)
                and not db.one("SELECT id FROM attendance WHERE uid=? AND departure IS NULL", uid), "Əvvəlcə işi tamamlayın.", 409)
        require(not busy and not shift, "Əvvəlcə çatdırılmanı və ya növbəni bağlayın.", 409)
        db.run("DELETE FROM sessions WHERE uid=?", uid)
    db.run("UPDATE users SET active=?,role=? WHERE id=?", int(data["active"]), role, uid)
    audit(db, actor, "account.change", uid, role + (" +" if data["active"] else " −"))
