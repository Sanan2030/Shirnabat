"""Kataloq, bonus, iş vaxtı və ehtiyat nüsxələri."""
import base64
import binascii
import io
import json
import re
import time
from collections import Counter
from datetime import date, timedelta

from .accounts import password_hash
from .common import allow, audit, encode, field, key, now, number, require, today


def photo(data):
    value = field(data, "photo", 125000, True)
    if value:
        prefix = "data:image/jpeg;base64,"
        require(value.startswith(prefix), "JPEG seçin.")
        try:
            raw = base64.b64decode(value[len(prefix):], validate=True)
        except (ValueError, binascii.Error):
            raw = b""
        require(raw.startswith(b"\xff\xd8\xff") and raw.endswith(b"\xff\xd9"), "Şəkil xətası.")
    return value


def products(db, data):
    pid = field(data, "id", 32, True)
    recipe = data.get("recipe")
    valid = {i["id"] for i in db.all("SELECT id FROM ingredients")}
    require(isinstance(recipe, dict) and recipe and recipe.keys() <= valid, "Resepti yoxlayın.")
    for qty in recipe.values():
        number(qty, 1, 100000)
    size = field(data, "size")
    require(size in ("S", "L"), "Ölçünü seçin.")
    values = (field(data, "name", 70), field(data, "category", 32), size, number(data.get("price")),
              encode(recipe), field(data, "allergens", 160), number(data.get("overhead"), 0))
    image = photo(data)
    if pid:
        old = db.one("SELECT image FROM products WHERE id=?", pid)
        require(old, "Məhsul tapılmadı.", 404)
        db.run("UPDATE products SET name=?,category=?,size_code=?,price=?,recipe=?,allergens=?,overhead=?,image=? WHERE id=?",
               *values, image or old["image"], pid)
    else:
        pid = key()
        db.run("INSERT INTO products(name,category,size_code,price,recipe,allergens,overhead,image,id,stock) "
               "VALUES(?,?,?,?,?,?,?,?,?,0)", *values, image, pid)
    return pid


def move(db, user, lot, delta, reason):
    db.run("INSERT INTO movements VALUES(?,?,?,?,?,?)", key(), lot, user["id"], now(), delta, reason)


def operate(db, user, data):
    action = field(data, "action")
    uid = user["id"]
    target = field(data, "id", 64, True) or uid
    info = ""
    if action in ("password", "reset", "revoke"):
        if action == "reset":
            allow(user)
            require(db.one("SELECT id FROM users WHERE id=? AND role!='admin'", target), "Hesab tapılmadı.")
        else:
            target = uid
        account = db.one("SELECT password,email FROM users WHERE id=?", target)
        if action == "password":
            import hmac
            saved = account["password"]
            require(hmac.compare_digest(saved, password_hash(field(data, "old", 128), saved.split(".")[0])),
                    "Cari şifrə yanlışdır.", 403)
        if action != "revoke":
            password = field(data, "password", 128)
            require(len(password) >= 10, "Şifrə ən azı 10 simvol olmalıdır.")
            db.run("UPDATE users SET password=? WHERE id=?", password_hash(password), target)
            db.run("DELETE FROM failures WHERE email=?", account["email"])
        db.run("DELETE FROM sessions WHERE uid=?", target)
    elif action == "favorite":
        allow(user, "customer")
        require(db.one("SELECT id FROM products WHERE id=? AND active=1", target), "Məhsul tapılmadı.")
        if db.one("SELECT uid FROM favorites WHERE uid=? AND product=?", uid, target):
            db.run("DELETE FROM favorites WHERE uid=? AND product=?", uid, target)
        else:
            db.run("INSERT INTO favorites VALUES(?,?)", uid, target)
    elif action == "review":
        require(db.one("SELECT id FROM orders WHERE id=? AND uid=? AND channel='web' AND stage IN ('delivered','collected')",
                       target, uid), "Bu sifariş üçün rəy yazmaq olmur.", 403)
        require(not db.one("SELECT oid FROM reviews WHERE oid=?", target), "Rəy artıq yazılıb.", 409)
        db.run("INSERT INTO reviews VALUES(?,?,?)", target, number(data.get("rating"), 1, 5), field(data, "comment", 280, True))
    elif action in ("in", "out"):
        require(user["role"] != "customer", "İşçi hesabı tələb olunur.", 403)
        active = db.one("SELECT id FROM attendance WHERE uid=? AND departure IS NULL", uid)
        require(bool(active) == (action == "out"), "İş vaxtını yoxlayın.", 409)
        if active:
            db.run("UPDATE attendance SET departure=? WHERE id=?", now(), active["id"])
        else:
            db.run("INSERT INTO attendance SELECT ?,id,?,NULL,wage FROM users WHERE id=?", key(), now(), uid)
        target = uid
    elif action in ("count", "supplier", "strategy"):
        allow(user, "warehouse")
        if action == "count":
            lot = db.one("SELECT * FROM lots WHERE id=?", target)
            amt = number(data.get("amount"), 0)
            require(lot and amt >= lot["held"] and lot["amount"] == data.get("before"),
                    "Qalıq dəyişib və ya rezervdən azdır.", 409)
            info = field(data, "reason", 100)
            db.run("UPDATE lots SET amount=? WHERE id=?", amt, target)
            move(db, user, target, amt-lot["amount"], info)
        elif action == "supplier":
            target = field(data, "name", 80)
            db.run("INSERT INTO suppliers VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET contact=excluded.contact,notes=excluded.notes",
                   target, field(data, "contact", 80), field(data, "notes", 160, True))
        else:
            require(target in ("FIFO", "FEFO"), "Strategiya yanlışdır.")
            db.run("UPDATE settings SET value=? WHERE id='strategy'", target)
    else:
        allow(user)
        if action == "product":
            target = products(db, data)
        elif action == "toggle":
            require(db.one("SELECT id FROM products WHERE id=?", target), "Məhsul tapılmadı.")
            db.run("UPDATE products SET active=1-active WHERE id=?", target)
        elif action == "wage":
            require(db.one("SELECT id FROM users WHERE id=? AND role!='customer'", target), "İşçi tapılmadı.")
            db.run("UPDATE users SET wage=? WHERE id=?", number(data.get("wage"), 0), target)
        elif action == "coupon":
            target = field(data, "code", 20).upper()
            require(re.fullmatch("[A-Z0-9-]+", target), "Kupon kodunu yoxlayın.")
            percent = number(data.get("percent"), 1, 80)
            db.run("INSERT INTO coupons VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET percent=excluded.percent,active=excluded.active",
                   target, percent, number(data.get("active"), 0, 1))
            info = str(percent)
        elif action == "assign":
            baker = field(data, "baker", 64, True)
            require(not baker or db.one("SELECT id FROM users WHERE id=? AND role='baker' AND active=1", baker),
                    "Aşpazı yoxlayın.")
            require(db.one("SELECT id FROM orders WHERE id=? AND stage='preparing'", target), "İstehsal aktiv deyil.", 409)
            db.run("UPDATE orders SET baker=?,priority=?,minutes=? WHERE id=?", baker or None,
                   number(data.get("priority"), 0, 1), number(data.get("minutes"), 1, 1440), target)
            info = baker
        elif action == "snapshot":
            snap = db.one("SELECT body FROM snapshots WHERE day=?", target)
            require(snap, "Nüsxə tapılmadı.", 404)
            audit(db, user, "snapshot.download", target)
            return json.loads(snap["body"])
        elif action == "excel":
            return excel(data)
        else:
            require(False, "Əməliyyat yanlışdır.")
    audit(db, user, "studio." + action, target, info)
    return {"id": target}


def excel(data):
    import xlsxwriter
    rows = data.get("rows")
    require(isinstance(rows, list) and len(rows) <= 5000, "Sətirləri yoxlayın.")
    stream = io.BytesIO()
    book = xlsxwriter.Workbook(stream, {"in_memory": True, "strings_to_formulas": False, "strings_to_urls": False})
    sheet = book.add_worksheet("Şirnabat")
    sheet.set_column(0, 6, 25)
    style = book.add_format({"bold": True, "bg_color": "#74213B", "font_color": "white"})
    for i, row in enumerate(rows):
        require(isinstance(row, list) and len(row) <= 16 and all(type(v) in (str, int, float) for v in row), "Sətir xətası.")
        sheet.write_row(i, 0, row, style if i == 0 else None)
    sheet.freeze_panes(1, 0)
    book.close()
    return {"file": base64.b64encode(stream.getvalue()).decode("ascii")}


def snapshot(db):
    day = today()
    if db.one("SELECT day FROM snapshots WHERE day=?", day):
        return
    tables = ("ingredients", "lots", "products", "shifts", "orders", "events", "suppliers", "favorites",
              "reviews", "attendance", "settings", "coupons", "movements", "designs", "schema_versions")
    data = {t: db.all("SELECT * FROM " + t) for t in tables}
    data["users"] = db.all("SELECT id,email,name,phone,role,active,points,wage FROM users")
    db.run("INSERT INTO snapshots VALUES(?,?)", day, encode(data))
    db.run("DELETE FROM snapshots WHERE day NOT IN (SELECT day FROM snapshots ORDER BY day DESC LIMIT 7)")


def extend(db, output, user):
    uid, role = user["id"], user["role"]
    output["sessions"] = db.one("SELECT COUNT(*) AS n FROM sessions WHERE uid=? AND expires>?", uid, int(time.time()))["n"]
    if role in ("customer", "admin"):
        output["favorites"] = [r["product"] for r in db.all("SELECT product FROM favorites WHERE uid=?", uid)]
        output["coupons"] = db.all("SELECT * FROM coupons" + ("" if role == "admin" else " WHERE active=1"))
    if role != "customer":
        output["attendance"] = db.all("SELECT * FROM attendance " + ("" if role == "admin" else "WHERE uid=? ")
                                      + "ORDER BY entry DESC", *([] if role == "admin" else [uid]))
    if role == "admin":
        output["snapshots"] = db.all("SELECT day FROM snapshots ORDER BY day DESC")
    if role not in ("warehouse", "admin"):
        return
    output["strategy"] = db.one("SELECT value FROM settings WHERE id='strategy'")["value"]
    output["suppliers"] = db.all("SELECT * FROM suppliers ORDER BY name")
    output["movements"] = db.all("SELECT m.*,l.code,l.ingredient,u.name FROM movements m JOIN lots l ON l.id=m.lot "
                                 "JOIN users u ON m.uid=u.id ORDER BY m.stamp DESC LIMIT 150")
    start = (date.fromisoformat(today()) - timedelta(days=27)).isoformat()
    sold = Counter()
    for row in db.all("SELECT items FROM orders WHERE completed>=? AND channel!='plan'", start):
        for line in json.loads(row["items"]):
            sold[line["id"]] += line["qty"]
    demand = Counter()
    for p in output["products"]:
        p["forecast"] = (sold[p["id"]] + 3) // 4 if p["active"] else 0
        for k, q in p["recipe"].items():
            demand[k] += p["forecast"] * q
    output["demand"] = demand

