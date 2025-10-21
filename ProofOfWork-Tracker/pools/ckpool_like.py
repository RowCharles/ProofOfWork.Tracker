import requests

class CKPoolLikeAdapter:
    """Generic adapter for CKPool siblings (same JSON shape)."""
    def __init__(self, pool_id: str, name: str, base_url: str):
        self.id = pool_id
        self.name = name
        self.base_url = base_url.rstrip("/")
        self.pool_type = "solo"

    def summary(self):
        # No public aggregate summary; keep nulls consistent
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
        url = f"{self.base_url}/users/{address}"
        r = requests.get(url, timeout=8)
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
