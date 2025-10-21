import requests

# Public stats
BRAIINS_STATS = "https://slushpool.com/api/v1/public/stats"  # BTC pool-wide stats

class BraiinsAdapter:
    id = "braiins"
    name = "Braiins (SlushPool)"
    pool_type = "pplns"

    def summary(self):
        try:
            r = requests.get(BRAIINS_STATS, timeout=8)
            j = r.json() if r.ok else {}
            # Structure: {"btc": {"pool": {"hashrate_unit":"PH/s","hashrate":..., "active_workers":...}, ...}}
            btc = j.get("btc", {})
            pool = btc.get("pool", {})
            hashrate = pool.get("hashrate")
            unit = pool.get("hashrate_unit", "")
            # Normalize to TH/s if possible
            mult = {"H/s":1e-12, "KH/s":1e-9, "MH/s":1e-6, "GH/s":1e-3, "TH/s":1, "PH/s":1e3, "EH/s":1e6}
            hashrate_ths = None
            if hashrate is not None and unit in mult:
                hashrate_ths = float(hashrate) * mult[unit]
            active_miners = pool.get("active_workers")

            return {
                "pool": self.id,
                "name": self.name,
                "type": self.pool_type,
                "hashrate_ths": hashrate_ths,
                "fee_percent": None,  # fee varies; leave null
                "active_miners": active_miners,
                "blocks_24h": None,
                "luck_24h": None,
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
        # Braiins is account-based; no wallet-lookup public API.
        return {
            "address": address,
            "workers": None,
            "hashrate": {"1m": None, "5m": None, "1h": None, "1d": None, "7d": None},
            "shares": None,
            "bestshare": None,
            "lastshare_unix": None,
        }
