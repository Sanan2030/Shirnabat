CREATE INDEX order_owner ON orders(uid,created);
CREATE INDEX order_queue ON orders(stage,due);
CREATE INDEX raw_fifo ON lots(ingredient,received,id);
CREATE INDEX history ON events(target,stamp);
CREATE INDEX session_owner ON sessions(uid);
CREATE UNIQUE INDEX single_open_shift ON shifts(uid) WHERE closed IS NULL;
