import requests

# Public docs are sparse; these endpoints may vary by region/account.
# We'll pull pool-wide public stats where possible.
VIABTC_POOL_API = "https://www.viabtc.net/api/v1/pool"
VIABTC_HASHRATE_API = "https://www.viabtc.net/api/v1/hashrate"

class ViaBTCAdapter:
    id = "viabtc"
    name = "ViaBTC"
    pool_type = "pps"

    def summary(self):
        try:
            r = requests.get(VIABTC_POOL_API, timeout=8)
            j = r.json() if r.ok else {}
        except Exception:
            j = {}

        # Many fields need auth; we'll keep null if missing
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
        # ViaBTC is account-based, not address-based → we cannot fetch per-wallet
        # without API key. Return nulls gracefully.
        return {
            "address": address,
            "workers": None,
            "hashrate": {"1m": None, "5m": None, "1h": None, "1d": None, "7d": None},
            "shares": None,
            "bestshare": None,
            "lastshare_unix": None,
        }
