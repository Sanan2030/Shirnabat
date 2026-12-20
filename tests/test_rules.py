import unittest

from bakery.common import Fault, number
from bakery.orders import custom_limit


class Rules(unittest.TestCase):
    def test_limit_inclusive(self):
        custom_limit(10, 200)

    def test_excess_large(self):
        with self.assertRaises(Fault):
            custom_limit(11, 0)

    def test_excess_small(self):
        with self.assertRaises(Fault):
            custom_limit(0, 201)

    def test_positive_integer_only(self):
        for bad in (0, -1, 1.5, "1", True, None):
            with self.subTest(bad=bad), self.assertRaises(Fault):
                number(bad)
