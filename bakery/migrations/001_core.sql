CREATE TABLE users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT NOT NULL,
 password TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE sessions (
 digest TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id), expires BIGINT NOT NULL
);
CREATE TABLE ingredients (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, unit TEXT NOT NULL, minimum INTEGER NOT NULL CHECK(minimum>=0)
);
CREATE TABLE lots (
 id TEXT PRIMARY KEY, ingredient TEXT NOT NULL REFERENCES ingredients(id), code TEXT NOT NULL,
 supplier TEXT NOT NULL, received TEXT NOT NULL, expires TEXT NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>=0), held INTEGER NOT NULL DEFAULT 0 CHECK(held>=0 AND held<=amount),
 UNIQUE(ingredient,code)
);
CREATE TABLE products (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, size_code TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price>0), recipe TEXT NOT NULL, stock INTEGER NOT NULL CHECK(stock>=0)
);
CREATE TABLE shifts (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id), opened TEXT NOT NULL,
 closed TEXT, opening INTEGER NOT NULL CHECK(opening>=0)
);
CREATE TABLE orders (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id), request_key TEXT NOT NULL,
 channel TEXT NOT NULL, stage TEXT NOT NULL, items TEXT NOT NULL, needs TEXT NOT NULL,
 allocation TEXT NOT NULL, used TEXT NOT NULL, created TEXT NOT NULL, due TEXT NOT NULL,
 delivery TEXT NOT NULL, address TEXT NOT NULL, phone TEXT NOT NULL, note TEXT NOT NULL,
 total INTEGER NOT NULL, paid INTEGER NOT NULL CHECK(paid>=0 AND paid<=total),
 payment TEXT NOT NULL, courier TEXT REFERENCES users(id), shift_id TEXT REFERENCES shifts(id),
 material TEXT NOT NULL, completed TEXT, UNIQUE(uid,request_key)
);
CREATE TABLE events (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL,
 target TEXT NOT NULL, stamp TEXT NOT NULL, detail TEXT NOT NULL
);
