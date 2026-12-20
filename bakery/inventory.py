"""Lotların qəbulu, FIFO rezervi, faktiki sərf və buraxılma."""
import json

from .common import allow, audit, field, key, now, number, require, today, valid_date


def stock(db):
    raw = {row["id"]: dict(row, quantity=0, reserved=0, free=0, lots=[]) for row in db.all("SELECT * FROM ingredients ORDER BY name")}
    for lot in db.all("SELECT * FROM lots ORDER BY received,id"):
        item = raw[lot["ingredient"]]
        lot["expired"] = lot["expires"] < today()
        item["lots"].append(lot)
        item["reserved"] += lot["held"]
        item["quantity"] += lot["amount"]
        if not lot["expired"]:
            item["free"] += lot["amount"] - lot["held"]
    return raw


def catalog(db, raw, internal=False):
    rows = db.all("SELECT * FROM products ORDER BY CASE id WHEN 'berry' THEN 0 WHEN 'pakhlava' THEN 1 WHEN 'choco' THEN 2 ELSE 3 END,name")
    for product in rows:
        recipe = json.loads(product.pop("recipe"))
        product["ingredients"] = [raw[k]["name"] for k in recipe]
        product["available"] = min(raw[k]["free"] // q for k, q in recipe.items())
        if internal:
            product["recipe"] = recipe
        else:
            del product["stock"]
    return rows


def receive(db, user, data):
    allow(user, "warehouse")
    item = field(data, "ingredient")
    code = field(data, "code", 40)
    supplier = field(data, "supplier", 80)
    qty = number(data.get("amount"))
    expires = valid_date(data.get("expires"))
    require(db.one("SELECT id FROM ingredients WHERE id=?", item), "Xammal tapılmadı.")
    require(not db.one("SELECT id FROM lots WHERE ingredient=? AND code=?", item, code), "Bu partiya artıq var.", 409)
    db.run("INSERT INTO lots VALUES(?,?,?,?,?,?,?,0)", key(), item, code, supplier, now(), expires, qty)
    db.run("UPDATE ingredients SET minimum=? WHERE id=?", number(data.get("minimum"), 0), item)
    audit(db, user, "stock.in", item, f"{code} · +{qty} q")


def reserve(db, needs, due):
    result = {}
    for item, required in needs.items():
        left = required
        lots = db.all(
            "SELECT * FROM lots WHERE ingredient=? AND expires>=? AND amount>held ORDER BY received,id",
            item, max(today(), due),
        )
        for lot in lots:
            amount = min(left, lot["amount"] - lot["held"])
            db.run("UPDATE lots SET held=held+? WHERE id=?", amount, lot["id"])
            result[lot["id"]] = amount
            left -= amount
            if not left:
                break
        if left:
            name = db.one("SELECT name FROM ingredients WHERE id=?", item)["name"]
            require(False, f"{name} üçün uyğun ehtiyat çatmır. Əlavə {left} q lazımdır.", 409)
    return result


def release(db, allocation):
    for lot, qty in allocation.items():
        db.run("UPDATE lots SET held=held-? WHERE id=?", qty, lot)


def consume(db, allocation, needs, actual):
    require(isinstance(actual, dict) and actual.keys() == needs.keys(), "Bütün xammal üzrə faktiki sərfi yazın.")
    for amount in actual.values():
        number(amount)
    # The transaction keeps other orders' reservations intact, even if actual > expected.
    release(db, allocation)
    consumed = reserve(db, actual, today())
    for lot, qty in consumed.items():
        db.run("UPDATE lots SET held=held-?,amount=amount-? WHERE id=?", qty, qty, lot)
    return consumed
