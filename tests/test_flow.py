import io
import json
import os
import secrets
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from unittest.mock import patch

from api.service import app
from bakery import orders
from bakery.common import Fault, key, today
from bakery.db import READY, transaction


def call(path, payload=None, cookie="", method=None):
    raw = json.dumps(payload).encode() if payload is not None else b""
    response = {}
    env = {
        "REQUEST_METHOD": method or ("POST" if raw else "GET"),
        "PATH_INFO": path.split("?")[0], "QUERY_STRING": path.partition("?")[2],
        "wsgi.input": io.BytesIO(raw), "HTTP_COOKIE": cookie,
        "CONTENT_TYPE": "application/json", "CONTENT_LENGTH": str(len(raw)),
    }

    def start(status, headers):
        response.update(status=int(status[:3]), headers=dict(headers))

    with redirect_stdout(io.StringIO()):
        result = b"".join(app(env, start))
    data = json.loads(result) if "json" in response["headers"]["Content-Type"] else result
    return response["status"], data, response["headers"].get("Set-Cookie", "").split(";")[0]


def basket(**changes):
    return dict({
        "channel": "web", "request": key(), "delivery": "courier", "address": "Nümunə küçəsi 1",
        "phone": "0501112233", "due": today(), "items": {"berry": 1}, "payment": "later",
    }, **changes)


class Flow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.secret = secrets.token_urlsafe(14)
        cls.env = patch.dict(os.environ, {
            "DATABASE_URL": os.getenv("TEST_DATABASE_URL", ""), "POSTGRES_URL": "", "VERCEL": "",
            "SQLITE_PATH": cls.tmp.name + "/test.db", "ADMIN_EMAIL": "test@example.org",
            "ADMIN_PASSWORD": cls.secret, "DEBUG_LOCAL": "1",
        })
        cls.env.start()
        cls.admin = call("/v1/login", {"email": "test@example.org", "password": cls.secret})[2]
        assert cls.admin, "Use an isolated empty database for TEST_DATABASE_URL"

    @classmethod
    def tearDownClass(cls):
        READY.clear()
        cls.env.stop()
        cls.tmp.cleanup()

    def setUp(self):
        self.email = key() + "@gmail.com"
        self.person = dict(name="Sınaq", email=self.email, password=self.secret, phone="0501112233")
        self.assertEqual(call("/v1/register", self.person)[0], 200)
        self.client = call("/v1/login", self.person)[2]
        self.assertTrue(self.client)

    def state(self, cookie=None):
        return call("/v1/state", cookie=cookie or self.admin)[1]

    def create(self, **changes):
        code, result, _ = call("/v1/orders", basket(**changes), self.client)
        self.assertEqual(code, 200, result)
        return result["id"]

    def step(self, oid, action, status=200, actor=None, **extra):
        result = call("/v1/transition", dict(id=oid, action=action, **extra), actor or self.admin)
        self.assertEqual(result[0], status, result)

    def staff(self, role):
        data = dict(self.person, email=key() + "@example.org", role=role)
        status, user, _ = call("/v1/staff", data, self.admin)
        self.assertEqual(status, 200)
        return user["id"], call("/v1/login", data)[2]

    def raw(self, name="flour"):
        r = self.state()["raw"][name]
        return r["quantity"], r["reserved"], r["free"]

    def test_vercel_and_health(self):
        self.assertEqual(call("/health")[1]["ok"], True)
        self.assertEqual(call("/api/service?route=state")[1], call("/v1/state")[1])
        self.assertEqual(call("/v1/orders")[0], 405)
        self.assertEqual(call("/v1/unknown")[0], 404)
        self.assertIn(b"html", call("/")[1])
        with patch.dict(os.environ, {"VERCEL": "1", "DATABASE_URL": "", "POSTGRES_URL": ""}):
            self.assertEqual(call("/health")[0], 503)

    def test_signup_sessions_and_roles(self):
        self.assertEqual(call("/v1/register", self.person)[0], 409)
        self.assertEqual(call("/v1/login", dict(self.person, password="wrong"))[0], 401)
        self.assertEqual(call("/v1/orders", basket())[0], 401)
        self.assertEqual(call("/v1/staff", self.person, self.client)[0], 403)
        self.assertEqual(call("/v1/lots", {}, self.client)[0], 403)
        self.assertNotIn("raw", self.state(self.client))
        staff, cookie = self.staff("warehouse")
        self.assertIn("raw", self.state(cookie))
        self.assertEqual(call("/v1/accounts", dict(id=staff, role="warehouse", active=False), self.admin)[0], 200)
        self.assertIsNone(self.state(cookie)["me"])
        call("/v1/logout", {}, self.client)
        self.assertIsNone(self.state(self.client)["me"])

    def test_cancel_and_duplicate(self):
        qty, held, free = self.raw()
        payload = basket(payment="half", simulate="ok", total=1)
        a = call("/v1/orders", payload, self.client)[1]
        b = call("/v1/orders", payload, self.client)[1]
        self.assertEqual(a, b)
        self.assertEqual(self.raw(), (qty, held + 320, free - 320))
        order = self.state(self.client)["orders"][0]
        self.assertEqual((order["total"], order["paid"]), (3800, 1900))
        self.step(a["id"], "approve", 403, self.client)
        self.step(a["id"], "cancel", actor=self.client)
        self.step(a["id"], "cancel", 409)
        self.assertEqual(self.raw(), (qty, held, free))

    def test_rollback_missing_or_payment(self):
        before = self.raw()
        for changes, status in [
            ({"items": {}}, 400), ({"items": {"missing": 1}}, 404),
            ({"address": ""}, 400), ({"items": {"berry": 11}, "custom": True, "note": "X"}, 400),
            ({"items": {"berry": 25}}, 409), ({"payment": "half", "simulate": "fail"}, 402),
            ({"due": "2099-12-31"}, 409), ({"due": "2020-01-01"}, 400),
        ]:
            with self.subTest(data=changes):
                self.assertEqual(call("/v1/orders", basket(**changes), self.client)[0], status)
                self.assertEqual(self.raw(), before)
        self.assertEqual(self.state(self.client)["orders"], [])

    def test_production_to_delivery(self):
        courier = self.staff("courier")[1]
        other = self.staff("courier")[1]
        baker = self.staff("baker")[1]
        warehouse = self.staff("warehouse")[1]
        qty, held, free = self.raw()
        oid = self.create()
        self.step(oid, "deliver", 409)
        self.step(oid, "approve")
        self.step(oid, "finish", 409)
        self.step(oid, "grant", 409)
        self.step(oid, "request", actor=baker)
        self.step(oid, "request", 409, baker)
        self.step(oid, "reject", actor=warehouse)
        self.step(oid, "request", actor=baker)
        self.step(oid, "grant", actor=warehouse)
        needs = self.state(baker)["orders"][0]["needs"]
        self.step(oid, "finish", 400, baker, actual={})
        self.step(oid, "finish", 409, baker, actual=dict(needs, flour=900000))
        self.assertEqual(self.raw(), (qty, held + 320, free - 320))
        self.step(oid, "finish", actor=baker, actual=dict(needs, flour=300))
        self.assertEqual(self.raw(), (qty - 300, held, free - 300))
        self.step(oid, "finish", 409, baker, actual=needs)
        self.step(oid, "pickup", 409)
        self.step(oid, "claim", actor=courier)
        self.step(oid, "claim", 409, other)
        self.step(oid, "depart", 403, other)
        self.step(oid, "depart", actor=courier)
        self.step(oid, "deliver", actor=courier)
        self.step(oid, "depart", 409, courier)
        self.step(oid, "cancel", 409)
        self.assertEqual(self.state(self.client)["orders"][0]["stage"], "delivered")

    def test_pickup_more_than_reserved(self):
        qty, held, free = self.raw()
        oid = self.create(delivery="pickup")
        for action in ["approve", "request", "grant"]:
            self.step(oid, action)
        needs = self.state()["orders"][0]["needs"]
        self.step(oid, "finish", actual=dict(needs, flour=350))
        self.assertEqual(self.raw(), (qty - 350, held, free - 350))
        self.step(oid, "claim", 409)
        self.step(oid, "pickup")
        self.assertEqual(self.state(self.client)["orders"][0]["stage"], "collected")

    def test_fifo_lots_and_expiry(self):
        data = dict(ingredient="honey", code="T2", supplier="Test", amount=400, expires=today(), minimum=100)
        self.assertEqual(call("/v1/lots", data, self.admin)[0], 200)
        self.assertEqual(call("/v1/lots", data, self.admin)[0], 409)
        with transaction() as db:
            db.run("UPDATE lots SET amount=80 WHERE ingredient='honey' AND code='İLK-01'")
        oid = self.create(items={"honey": 1})
        rows = self.state()["raw"]["honey"]["lots"]
        self.assertEqual([r["held"] for r in rows], [80, 65])
        self.step(oid, "cancel")
        with transaction() as db:
            db.run("UPDATE lots SET expires='2000-01-01' WHERE ingredient='honey' AND code='İLK-01'")
        oid = self.create(items={"honey": 1})
        self.assertEqual([r["held"] for r in self.state()["raw"]["honey"]["lots"]], [0, 145])
        self.step(oid, "cancel")

    def test_plan_and_pos(self):
        user = self.staff("cashier")[1]
        payload = basket(channel="pos", payment="cash", items={"cookie": 2})
        self.assertEqual(call("/v1/orders", payload, user)[0], 409)
        self.assertEqual(call("/v1/shift", {"action": "open", "opening": 100}, user)[0], 200)
        plan = call("/v1/orders", basket(channel="plan", items={"cookie": 2}), self.admin)[1]["id"]
        self.step(plan, "request")
        self.step(plan, "grant")
        self.step(plan, "finish", actual=self.state()["orders"][0]["needs"])
        self.assertEqual(call("/v1/orders", payload, user)[0], 200)
        self.assertEqual(call("/v1/orders", dict(payload, request=key(), items={"cookie": 7}), user)[0], 409)
        self.assertEqual(call("/v1/shift", {"action": "close"}, user)[0], 200)
        shift = self.state(user)["shifts"][0]
        self.assertEqual((shift["sales"], shift["cash"]), (1, 360))

    def test_two_orders_for_last_cocoa(self):
        user = self.state(self.client)["me"]
        with transaction() as db:
            db.run("UPDATE lots SET amount=95 WHERE ingredient='cocoa'")

        def attempt(_):
            try:
                with transaction() as db:
                    orders.place(db, user, basket(items={"choco": 1}))
                return 200
            except Fault as exc:
                return exc.status

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(attempt, range(2))), [200, 409])
        self.assertEqual(self.raw("cocoa"), (95, 95, 0))
        self.assertEqual(len(self.state(self.client)["orders"]), 1)
