import requests

KANO_API = "https://kano.is/api/"  # returns pool JSON

class KanoAdapter:
    id = "kano"
    name = "KanoPool"
    pool_type = "pplns"

    def summary(self):
        try:
            r = requests.get(KANO_API, timeout=8)
            j = r.json() if r.ok else {}
            # Kano JSON has many fields; we'll map a few if present
            # Example fields: j["pool"]["hashrate"], j["users"], j["luck"]["day"]
            pool = j.get("pool", {})
            hashrate = pool.get("hashrate")
            # hashrate likely in PH/s numeric; convert to TH/s if we can
            hashrate_ths = float(hashrate)*1e3 if isinstance(hashrate,(int,float)) else None
            active = j.get("users")
            luck_day = None
            try:
                luck_day = float(j.get("luck", {}).get("day"))  # e.g. 102.3 (%)
                luck_day = luck_day/100.0
            except Exception:
                luck_day = None

            return {
                "pool": self.id,
                "name": self.name,
                "type": self.pool_type,
                "hashrate_ths": hashrate_ths,
                "fee_percent": None,
                "active_miners": active if isinstance(active, int) else None,
                "blocks_24h": None,
                "luck_24h": luck_day,
            }
        except Exception:
            return {
                "pool": self.id,
                "name": self.name,
                "type": self.pool_type,
                "hashrate_ths": None,
                "fee_percent": None,
                "active_miners": None,
                "blocks_24h": None,
                "luck_24h": None,
            }

    def user(self, address: str):
        # Kano is account-based; no public wallet lookup
        return {
            "address": address,
            "workers": None,
            "hashrate": {"1m": None, "5m": None, "1h": None, "1d": None, "7d": None},
            "shares": None,
            "bestshare": None,
            "lastshare_unix": None,
        }
