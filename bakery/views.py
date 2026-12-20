"""Oxu modeli. Hər rol üçün yalnız onun işi ilə bağlı sahələr qaytarılır."""
import json

from . import inventory, studio
from .common import today

FILTERS = {
    "admin": "1=1",
    "customer": "o.uid=?",
    "baker": "o.stage='preparing'",
    "warehouse": "o.stage='preparing' AND o.material='requested'",
    "courier": "o.delivery='courier' AND (o.stage='ready' OR o.courier=?)",
    "cashier": "((o.delivery='pickup' AND o.stage='ready') OR (o.uid=? AND o.channel='pos'))",
}


def order_list(db, user):
    role = user["role"]
    condition = FILTERS[role]
    values = [user["id"]] if "?" in condition else []
    rows = db.all(
        "SELECT o.*,u.name, (SELECT name FROM users WHERE id=o.baker) AS cook,"
        "(SELECT rating FROM reviews WHERE oid=o.id) AS rating, (SELECT comment FROM reviews WHERE oid=o.id) AS comment,"
        "(SELECT COUNT(*) FROM designs WHERE oid=o.id) AS design,(SELECT MIN(e.stamp) FROM events e WHERE e.target=o.id "
        "AND e.action IN ('order.ready','order.stocked')) AS produced "
        "FROM orders o JOIN users u ON o.uid=u.id WHERE " + condition
        + " ORDER BY " + ("o.due,o.created" if role in ("warehouse", "baker") else "o.created DESC"),
        *values,
    )
    for row in rows:
        for k in ("needs", "used", "items"):
            row[k] = json.loads(row[k])
        for line in row["items"]:
            line.pop("overhead", None)
        if role != "admin":
            row.pop("cost")
            row.pop("baker")
        if role not in ("admin", "customer"):
            for k in ("comment", "rating", "coupon", "redeemed", "discount"):
                row.pop(k)
        if role not in ("admin", "baker"):
            for k in ("cook", "quality", "started", "priority", "minutes"):
                row.pop(k)
        if role not in ("admin", "baker", "customer"):
            row.pop("design")
        for k in ("allocation", "request_key", "uid", "shift_id", "courier"):
            del row[k]
        if role in ("baker", "warehouse"):
            for k in ("payment", "total", "paid", "phone", "address", "name"):
                del row[k]
            if role == "warehouse":
                del row["note"]
        elif role != "admin":
            del row["needs"], row["used"]
        if role == "courier":
            del row["note"]
            if row["stage"] not in ("claimed", "road"):
                del row["phone"], row["address"], row["name"]
    return rows


def state(db, user):
    role = user["role"] if user else "guest"
    raw = inventory.stock(db)
    internal = role in ("admin", "baker", "warehouse")
    result = {"me": user, "today": today(), "orders": []}
    if role in ("admin", "guest", "customer", "cashier", "warehouse", "baker"):
        result["products"] = inventory.catalog(db, raw, internal or role == "cashier")
        if role == "cashier":
            result["products"] = [p for p in result["products"] if p["active"]]
            for product in result["products"]:
                del product["cost"], product["overhead"]
                del product["recipe"]
    if not user:
        return result
    studio.extend(db, result, user)
    result["orders"] = order_list(db, user)
    if internal:
        result["ingredients"] = {k: v["name"] for k, v in raw.items()}
    if role in ("admin", "warehouse"):
        result["raw"] = raw
    if role in ("admin", "cashier"):
        result["shifts"] = db.all(
            "SELECT s.id,s.opened,s.closed,s.opening,"
            "COALESCE(SUM(CASE WHEN o.payment='cash' THEN o.total ELSE 0 END),0) AS cash,"
            "COALESCE(SUM(CASE WHEN o.payment='terminal' THEN o.total ELSE 0 END),0) AS terminal,"
            "COUNT(o.id) AS sales FROM shifts s LEFT JOIN orders o ON o.shift_id=s.id "
            "WHERE s.uid=? GROUP BY s.id,s.opened,s.closed,s.opening ORDER BY s.opened DESC LIMIT 10",
            user["id"],
        )
    if role == "admin":
        result["users"] = db.all("SELECT id,name,email,role,active,wage FROM users ORDER BY name")
        result["events"] = db.all(
            "SELECT e.stamp,e.action,e.target,e.detail,u.name FROM events e JOIN users u ON u.id=e.uid "
            "ORDER BY e.stamp DESC LIMIT 500"
        )
    return result
