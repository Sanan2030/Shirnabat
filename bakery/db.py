"""Bir tranzaksiya bir biznes əməliyyatını əhatə edir."""
import os
import sqlite3
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path
from threading import Lock

from .accounts import create
from .common import Fault, encode, key, now, today

READY = set()
STARTUP = Lock()
MIGRATIONS = Path(__file__).parent / "migrations"


class Database:
    def __init__(self, conn, postgres):
        self.conn = conn
        self.postgres = postgres

    def run(self, sql, *values):
        query = sql.replace("?", "%s") if self.postgres else sql
        return self.conn.execute(query, values)

    def one(self, sql, *values):
        row = self.run(sql, *values).fetchone()
        return dict(row) if row else None

    def all(self, sql, *values):
        return [dict(row) for row in self.run(sql, *values).fetchall()]


def seed(db):
    password = os.getenv("ADMIN_PASSWORD", "")
    if len(password.strip()) < 12:
        raise Fault("İlk açılış üçün ADMIN_PASSWORD təyin edin (ən azı 12 simvol).", 503)
    create(db, {
        "email": os.getenv("ADMIN_EMAIL", "admin@shirnabat.az"),
        "password": password, "name": "Administrator",
    }, bootstrap=True)
    expires = (date.fromisoformat(today()) + timedelta(days=90)).isoformat()
    for code, name in [
        ("flour", "Un"), ("sugar", "Şəkər"), ("butter", "Kərə yağı"), ("nuts", "Qoz"),
        ("cocoa", "Kakao"), ("cream", "Qaymaq"), ("berry", "Çiyələk"), ("honey", "Bal"),
    ]:
        db.run("INSERT INTO ingredients VALUES(?,?,?,?)", code, name, "q", 1500)
        db.run(
            "INSERT INTO lots(id,ingredient,code,supplier,received,expires,amount,held) VALUES(?,?,?,?,?,?,?,0)",
            key(), code, "İLK-01", "Nümunə təchizatçı", now(), expires, 10000,
        )
    for code, name, category, size, price, recipe in [
        ("berry", "Çiyələkli tort", "Tortlar", "L", 3800, dict(flour=320, sugar=160, cream=450, berry=250)),
        ("pakhlava", "Bakı paxlavası", "Milli", "S", 280, dict(flour=35, sugar=18, nuts=26, butter=20)),
        ("choco", "Şokoladlı tort", "Tortlar", "L", 4200, dict(flour=300, sugar=200, cocoa=95, cream=450)),
        ("honey", "Ballı tort", "Tortlar", "L", 3400, dict(honey=145, cream=420, flour=390, butter=130)),
        ("cookie", "Qozlu peçenye", "Peçenye", "S", 180, dict(flour=34, butter=14, sugar=12, nuts=15)),
        ("badam", "Şəkərbura", "Milli", "S", 250, dict(flour=40, sugar=15, nuts=30, butter=15)),
    ]:
        db.run("INSERT INTO products(id,name,category,size_code,price,recipe,stock) VALUES(?,?,?,?,?,?,?)", code, name, category, size, price, encode(recipe), 6)


def migrate(db):
    db.run("CREATE TABLE IF NOT EXISTS schema_versions(version TEXT PRIMARY KEY, applied TEXT NOT NULL)")
    for path in sorted(MIGRATIONS.glob("*.sql")):
        if path.name == "003_studio.sql" and not db.one("SELECT id FROM users WHERE role='admin'"):
            seed(db)
        if not db.one("SELECT version FROM schema_versions WHERE version=?", path.name):
            for sql in path.read_text(encoding="utf-8").split(";"):
                if sql.strip():
                    db.run(sql)
            db.run("INSERT INTO schema_versions VALUES(?,?)", path.name, now())
    if not db.one("SELECT id FROM users WHERE role='admin'"):
        seed(db)


@contextmanager
def transaction(write=True):
    url = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
    if os.getenv("VERCEL") and not url:
        raise Fault("Vercel üçün DATABASE_URL qoşulmalıdır.", 503)
    source = url or os.getenv("SQLITE_PATH", "shirnabat.db")
    if url:
        import psycopg
        from psycopg.rows import dict_row

        conn = psycopg.connect(url, row_factory=dict_row, prepare_threshold=None, connect_timeout=8)
    else:
        conn = sqlite3.connect(source, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
    db = Database(conn, bool(url))
    try:
        with STARTUP:
            if source not in READY:
                if url:
                    db.run("SELECT pg_advisory_xact_lock(740130)")
                else:
                    db.run("BEGIN IMMEDIATE")
                migrate(db)
                conn.commit()
                READY.add(source)
        if url:
            if write:
                # All instances take the same transaction lock before reading shared stock.
                db.run("SELECT pg_advisory_xact_lock(740130)")
            else:
                db.run("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        else:
            db.run("BEGIN IMMEDIATE" if write else "BEGIN")
        yield db
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
