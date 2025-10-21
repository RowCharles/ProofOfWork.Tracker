from .ckpool import CKPoolAdapter
from .ckpool_like import CKPoolLikeAdapter
from .viabtc import ViaBTCAdapter
from .braiins import BraiinsAdapter
from .kano import KanoAdapter

ADAPTERS = {
    "ckpool": CKPoolAdapter(),
    "ckpool-eu": CKPoolLikeAdapter("ckpool-eu", "CKPool (EU)", "https://eusolo.ckpool.org"),
    "ckpool-au": CKPoolLikeAdapter("ckpool-au", "CKPool (AU)", "https://ausolo.ckpool.org"),
    "viabtc": ViaBTCAdapter(),
    "braiins": BraiinsAdapter(),
    "kano": KanoAdapter(),
}

def get_adapter(key: str):
    key = (key or "").lower()
    return ADAPTERS.get(key)
