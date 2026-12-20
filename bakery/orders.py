"""Sifarişlər, gündəlik plan və status keçidləri."""
import json
from collections import Counter

from . import inventory, studio
from .accounts import phone
from .common import allow, audit, encode, field, key, now, number, require, today, valid_date

STEPS = {
    "approve": ("pending", "preparing", ()),
    "request": ("preparing", "preparing", ("baker",)),
    "grant": ("preparing", "preparing", ("warehouse",)),
    "reject": ("preparing", "preparing", ("warehouse",)),
    "finish": ("preparing", "ready", ("baker",)),
    "claim": ("ready", "claimed", ("courier",)),
    "depart": ("claimed", "road", ("courier",)),
    "deliver": ("road", "delivered", ("courier",)),
    "pickup": ("ready", "collected", ("cashier",)),
}
METHODS = {"later": 0, "half": 50, "card": 100, "cash": 100, "terminal": 100}


def custom_limit(large, small):
    require(large <= 10 and small <= 200, "Xüsusi sifariş limiti 10 böyük və 200 kiçik məhsuldur.")


def price_cart(db, lines, custom, pos):
    require(isinstance(lines, dict) and 0 < len(lines) <= 30, "Səbət boşdur və ya yanlışdır.")
    total = 0
    sizes = Counter()
    needs = Counter()
    items = []
    for code, value in lines.items():
        qty = number(value, 1, 500)
        p = db.one("SELECT * FROM products WHERE id=?", code)
        require(p and p["active"], "Məhsul tapılmadı.", 404)
        sizes[p["size_code"]] += qty
        items.append({"id": code, "name": p["name"], "qty": qty, "price": p["price"], "overhead": p["overhead"]})
        total += qty * p["price"]
        if pos:
            require(qty <= p["stock"], p["name"] + " üçün hazır məhsul çatmır.", 409)
            db.run("UPDATE products SET stock=stock-? WHERE id=?", qty, code)
        else:
            for item, amount in json.loads(p["recipe"]).items():
                needs[item] += amount * qty
    if custom:
        custom_limit(sizes["L"], sizes["S"])
    return items, total, needs


def place(db, user, data):
    channel = field(data, "channel")
    require(channel in ("web", "pos", "plan"), "Satış kanalı yanlışdır.")
    allow(user, *{"web": ("customer",), "pos": ("cashier",), "plan": ()}[channel])
    request = field(data, "request", 80)
    require(len(request) >= 12, "Sorğu açarı qısadır.")
    prior = db.one("SELECT id FROM orders WHERE uid=? AND request_key=?", user["id"], request)
    if prior:
        return prior
    payment, delivery, stage = "later", "pickup", "pending"
    address = tel = note = ""
    due = today()
    shift = None
    custom = False
    if channel == "web":
        delivery = field(data, "delivery")
        require(delivery in ("pickup", "courier"), "Təhvil növünü seçin.")
        if delivery == "courier":
            address = field(data, "address", 240)
        tel = phone(data)
        due = valid_date(data.get("due"))
        custom = data.get("custom") is True
        note = field(data, "note", 400, optional=not custom)
        if custom:
            note = "Xüsusi sifariş · " + note
        payment = field(data, "payment")
        require(payment in ("card", "half", "later"), "Ödəniş üsulu yanlışdır.")
    if channel == "pos":
        opened = db.one("SELECT id FROM shifts WHERE uid=? AND closed IS NULL", user["id"])
        require(opened, "Əvvəlcə növbə açın.", 409)
        shift = opened["id"]
        stage = "collected"
        payment = field(data, "payment")
        require(payment in ("cash", "terminal"), "Nağd və ya terminal seçin.")
    if channel == "plan":
        due = valid_date(data.get("due"))
        stage = "preparing"
        delivery = "stock"
        note = "Mağaza üçün istehsal"
    items, total, needs = price_cart(db, data.get("items"), custom, channel == "pos")
    if channel == "plan":
        total = 0
    coupon, discount, points, cost, photo = "", 0, 0, 0, ""
    if channel == "web":
        if custom:
            photo = studio.photo(data)
            if data.get("weight") or data.get("people"):
                grams = number(data.get("weight"), 100, 50000)
                persons = number(data.get("people"), 1, 500)
                note += f" · {grams} q / {persons} nəfər (arzu)"
        coupon = field(data, "coupon", 20, True).upper()
        if coupon:
            rule = db.one("SELECT percent FROM coupons WHERE code=? AND active=1", coupon)
            require(rule, "Kupon etibarsızdır.", 409)
            discount = (total * rule["percent"] + 50) // 100
        points = number(data.get("points", 0), 0)
        balance = db.one("SELECT points FROM users WHERE id=?", user["id"])["points"]
        require(points <= min(balance, total-discount), "Bonus balansı və məbləği yoxlayın.", 409)
        db.run("UPDATE users SET points=points-? WHERE id=?", points, user["id"])
        total -= discount + points
    if channel == "pos":
        costs = {p["id"]: p["cost"] for p in inventory.catalog(db, inventory.stock(db), True)}
        cost = sum(costs[i["id"]]*i["qty"] for i in items)
    allocation = inventory.reserve(db, needs, due)
    if payment in ("card", "half"):
        require(data.get("simulate") in ("ok", "fail"), "Demo ödəniş nəticəsini seçin.")
        require(data["simulate"] == "ok", "Ödəniş alınmadı. Sifariş və rezerv yaradılmadı.", 402)
    paid = (total * METHODS[payment] + 50) // 100
    oid = key()[:12].upper()
    db.run(
        "INSERT INTO orders(id,uid,request_key,channel,stage,items,needs,allocation,used,created,due,"
        "delivery,address,phone,note,total,paid,payment,shift_id,material,completed)"
        " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        oid, user["id"], request, channel, stage, encode(items), encode(needs), encode(allocation),
        "{}", now(), due, delivery, address, tel, note, total, paid, payment, shift,
        "none", now() if channel == "pos" else None,
    )
    db.run("UPDATE orders SET coupon=?,discount=?,redeemed=?,cost=?,started=? WHERE id=?", coupon, discount,
           points, cost, now() if channel == "plan" else None, oid)
    if photo:
        db.run("INSERT INTO designs VALUES(?,?)", oid, photo)
    audit(db, user, "order." + stage, oid, f"{channel} · {paid} qəpik")
    return {"id": oid}


def transition(db, user, data):
    allow(user, "customer", "baker", "warehouse", "cashier", "courier")
    oid = field(data, "id")
    action = field(data, "action")
    row = db.one("SELECT * FROM orders WHERE id=?", oid)
    require(row, "Sifariş tapılmadı.", 404)
    stage = row["stage"]
    if action == "cancel":
        if user["role"] == "customer":
            require(user["id"] == row["uid"] and stage == "pending", "Ləğv etmək olmur.", 403)
        elif user["role"] == "courier":
            require(row["courier"] == user["id"] and stage in ("claimed", "road"), "İcazə yoxdur.", 403)
        else:
            allow(user)
        require(stage in ("pending", "preparing", "claimed", "road"), "Bu mərhələdə ləğv etmək olmur.", 409)
        db.run("UPDATE users SET points=points+? WHERE id=?", row["redeemed"], row["uid"])
        inventory.release(db, json.loads(row["allocation"]))
        db.run("UPDATE orders SET stage='cancelled',allocation='{}',paid=0 WHERE id=?", oid)
        audit(db, user, "order.cancelled", oid, f"Demo geri ödəniş · {row['paid']} qəpik")
        return
    require(action in STEPS, "Əməliyyat yanlışdır.")
    before, after, roles = STEPS[action]
    allow(user, *roles)
    require(stage == before, "Mərhələ artıq dəyişib və ya keçid qadağandır.", 409)
    material = row["material"]
    detail = ""
    if action == "approve":
        db.run("UPDATE orders SET started=? WHERE id=?", now(), oid)
    if action in ("request", "finish") and row["baker"] and user["role"] != "admin":
        require(row["baker"] == user["id"], "İş digər aşpaza təyin edilib.", 403)
    if action == "request":
        require(material in ("none", "rejected"), "Sorğu artıq göndərilib.", 409)
        material = "requested"
    if action in ("grant", "reject"):
        require(material == "requested", "Aktiv xammal sorğusu yoxdur.", 409)
        material = "approved" if action == "grant" else "rejected"
    if action == "finish":
        require(material == "approved", "Anbarın təsdiqi lazımdır.", 409)
        actual = data.get("actual")
        used = inventory.consume(db, json.loads(row["allocation"]), json.loads(row["needs"]), actual)
        quality = field(data, "quality", 180)
        detail = encode(used)
        material_cost = 0
        for lid, qty in used.items():
            material_cost += db.one("SELECT cost FROM lots WHERE id=?", lid)["cost"] * qty
            studio.move(db, user, lid, -qty, oid)
        cost = (material_cost + 500) // 1000 + sum(i.get("overhead", 0)*i["qty"] for i in json.loads(row["items"]))
        db.run("UPDATE orders SET cost=?,quality=?,baker=? WHERE id=?", cost, quality, user["id"], oid)
        db.run("UPDATE orders SET allocation='{}',used=? WHERE id=?", encode(actual), oid)
        if row["channel"] == "plan":
            for line in json.loads(row["items"]):
                db.run("UPDATE products SET stock=stock+? WHERE id=?", line["qty"], line["id"])
            after = "stocked"
    if action == "claim":
        require(row["delivery"] == "courier", "Mağaza sifarişini kuryer götürə bilməz.", 409)
        db.run("UPDATE orders SET courier=? WHERE id=?", user["id"], oid)
    if action in ("depart", "deliver"):
        require(row["courier"] == user["id"], "Bu çatdırılma başqa kuryerə aiddir.", 403)
    if action == "pickup":
        require(row["delivery"] == "pickup", "Sifariş kuryer üçündür.", 409)
    if after in ("delivered", "collected", "stocked"):
        if row["channel"] == "web":
            db.run("UPDATE users SET points=points+? WHERE id=?", row["total"]*3//100, row["uid"])
        db.run("UPDATE orders SET paid=total,completed=? WHERE id=?", now(), oid)
    db.run("UPDATE orders SET stage=?,material=? WHERE id=?", after, material, oid)
    audit(db, user, "order." + (action if before == after else after), oid, detail)


def shift(db, user, data):
    allow(user, "cashier")
    uid = user["id"]
    active = db.one("SELECT id FROM shifts WHERE uid=? AND closed IS NULL", uid)
    action = field(data, "action")
    if action == "open":
        require(not active, "Növbə artıq açıqdır.", 409)
        sid = key()
        db.run("INSERT INTO shifts VALUES(?,?,?,NULL,?)", sid, uid, now(), number(data.get("opening"), 0))
    else:
        require(action == "close" and active, "Açıq növbə yoxdur.", 409)
        sid = active["id"]
        db.run("UPDATE shifts SET closed=? WHERE id=?", now(), sid)
    audit(db, user, "shift." + action, sid)
