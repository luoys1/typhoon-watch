import importlib.util
import unittest
from unittest.mock import patch
from datetime import datetime

spec = importlib.util.spec_from_file_location("fetch", "scripts/fetch_typhoons.py")
fetch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch)


class AdapterTests(unittest.TestCase):
    def test_missing_not_zero(self):
        p = fetch.point({"time": "2026-11-01 08:00:00", "lat": "20", "lng": "120"})
        self.assertIsNone(p["power"])
        self.assertTrue(p["time"].endswith("+08:00"))

    def test_invalid_coordinates_rejected(self):
        with self.assertRaises(ValueError):
            fetch.point({"time": "2026-11-01 08:00:00", "lat": "999", "lng": "120"})

    def test_no_active_is_not_latest_archive(self):
        with patch.object(fetch, "get_json", side_effect=[[], []]):
            result = fetch.fetch_snapshot(datetime.now(fetch.TZ))
        self.assertEqual(result["activeCount"], 0)
        self.assertEqual(result["typhoons"], [])

    def test_bad_activity_is_failure(self):
        with patch.object(fetch, "get_json", return_value={}):
            with self.assertRaises(ValueError):
                fetch.fetch_snapshot(datetime.now(fetch.TZ))

    def test_forecast_and_sorted_history(self):
        a = {"time": "2026-11-01 08:00:00", "lat": "20", "lng": "120"}
        b = dict(a, time="2026-11-01 14:00:00")
        b["forecast"] = [{"tm": "中国", "forecastpoints": [b.copy(), dict(a, time="2026-11-02 08:00:00")]}]
        r = fetch.normalize({"tfid": "202601", "name": "test", "points": [b, a]}, False)
        self.assertFalse(r["active"])
        self.assertEqual(r["points"][0]["time"], "2026-11-01T08:00:00+08:00")
        self.assertEqual(len(r["forecast"]["points"]), 1)


if __name__ == "__main__":
    unittest.main()
