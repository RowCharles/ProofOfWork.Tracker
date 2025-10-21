import requests

CKPOOL_BASE = "https://solo.ckpool.org"

class CKPoolAdapter:
    id = "ckpool"
    name = "CKPool (Solo)"
    pool_type = "solo"

    def summary(self):
        # CKPool has no single nice summary JSON; we'll leave most null.
        return {
            "pool": self.id,
            "name": self.name,
            "type": self.pool_type,
            "hashrate_ths": None,
            "fee_percent": 0.0,
            "active_miners": None,
            "blocks_24h": None,
            "luck_24h": None,
        }

    def user(self, address: str):
        if not address:
            raise ValueError("address required")
        r = requests.get(f"{CKPOOL_BASE}/users/{address}", timeout=8)
        r.raise_for_status()
        j = r.json()
        return {
            "address": address,
            "workers": j.get("workers"),
            "hashrate": {
                "1m": j.get("hashrate1m"),
                "5m": j.get("hashrate5m"),
                "1h": j.get("hashrate1hr"),
                "1d": j.get("hashrate1d"),
                "7d": j.get("hashrate7d"),
            },
            "shares": j.get("shares"),
            "bestshare": j.get("bestshare"),
            "lastshare_unix": j.get("lastshare"),
        }
