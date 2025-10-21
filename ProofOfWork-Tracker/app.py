import os, time, requests, math
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
from database import init_db, get_last_best_share, save_best_share, get_best_share_history
from pools.registry import get_adapter

app = Flask(__name__)
CORS(app)

CKPOOL_BASE = os.environ.get("CKPOOL_BASE_URL", "https://solo.ckpool.org")

init_db()

_prices_cache = {"eur": None, "usd": None, "stamp": 0}

def fetch_ckpool_user(address: str):
    url = f"{CKPOOL_BASE}/users/{address}"
    r = requests.get(url, timeout=10)
    r.raise_for_status()
    return r.json()

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/blocks")
def api_blocks():
    try:
        btc_block_time = None
        btc_block_height = None
        btc_block_miner = None
        try:
            r = requests.get("https://mempool.space/api/v1/blocks", timeout=10)
            blocks = r.json()
            
            if blocks and len(blocks) > 0:
                latest_block = blocks[0]
                btc_block_height = latest_block.get("height")
                btc_block_time = latest_block.get("timestamp")
                
                extras = latest_block.get("extras", {})
                pool_info = extras.get("pool", {})
                btc_block_miner = pool_info.get("name", "Unknown Pool")
        except:
            pass
        
        return jsonify({
            "lastBlockMiner": btc_block_miner,
            "currentBlockTime": btc_block_time,
            "currentBlockHeight": btc_block_height
        })
    except Exception as e:
        return jsonify({"error": "Server error", "detail": str(e)}), 500

@app.route("/api/network/summary")
def network_summary():
    s = {}
    try:
        fees = requests.get("https://mempool.space/api/v1/fees/recommended", timeout=8).json()
        blocks = requests.get("https://mempool.space/api/blocks", timeout=8).json()
        mem = requests.get("https://mempool.space/api/mempool", timeout=8).json()
        diff = requests.get("https://mempool.space/api/v1/difficulty-adjustment", timeout=8).json()
        stats = requests.get("https://mempool.space/api/v1/statistics/2h", timeout=8).json()
        
        last = blocks[0]
        pool = (last.get("extras") or {}).get("pool", {})
        
        # average tx fees in sats over last ~2h -> convert to BTC
        avg_fees_btc = None
        try:
            avg_fees_sats = stats.get("avgTxFees", 0)
            avg_fees_btc = (avg_fees_sats or 0) / 1e8
        except Exception:
            avg_fees_btc = None
        
        subsidy_btc = 3.125  # update if halving changes
        est_block_reward_btc = round((subsidy_btc + (avg_fees_btc or 0)), 8)
        
        s = {
            "height": last["height"],
            "last_block_time": last["timestamp"],
            "last_block_pool": pool.get("name") or "Unknown",
            "mempool": mem,
            "fees": fees,
            "difficulty": diff,
            "current_difficulty": last.get("difficulty"),
            "avg_fees_btc": avg_fees_btc,
            "est_block_reward_btc": est_block_reward_btc,
            "server_time": int(time.time())
        }
    except Exception as e:
        return jsonify({"error": "mempool api", "detail": str(e)}), 502
    return jsonify(s)

@app.route("/api/network/pool-shares")
def pool_shares():
    window = (request.args.get("window") or "1w").lower()
    if window not in ("24h", "3d", "1w"):
        window = "1w"
    url = f"https://mempool.space/api/v1/mining/pools/{window}"
    try:
        r = requests.get(url, timeout=8)
        r.raise_for_status()
        response = r.json()
        pools = response.get("pools", [])
        
        total_blocks = sum(p.get("blockCount", 0) for p in pools)
        if total_blocks == 0:
            return jsonify({
                "window": window,
                "items": [],
                "total_share": 0,
                "updated": int(time.time())
            })
        
        for p in pools:
            p["share"] = p.get("blockCount", 0) / total_blocks
            p["blocks"] = p.get("blockCount", 0)
        
        pools = sorted(pools, key=lambda x: x.get("share", 0), reverse=True)
        top = pools[:8]
        
        others_share = sum(x.get("share", 0) for x in pools[8:])
        others_blocks = sum(x.get("blocks", 0) for x in pools[8:])
        if others_share > 0:
            top.append({"name": "Others", "share": others_share, "blocks": others_blocks})
        
        total_share = sum(x.get("share", 0) for x in top)
        
        return jsonify({
            "window": window,
            "items": top,
            "total_share": total_share,
            "updated": int(time.time())
        })
    except requests.HTTPError as e:
        return jsonify({"error": "upstream_http", "detail": str(e)}), 502
    except Exception as e:
        return jsonify({"error": "server_error", "detail": str(e)}), 500

def expected_time_seconds(difficulty, miner_ths):
    H = miner_ths * 1e12
    return (difficulty * (2**32)) / H

def prob_within_seconds(difficulty, miner_ths, t_seconds):
    lam = t_seconds / expected_time_seconds(difficulty, miner_ths)
    return 1 - math.exp(-lam)

@app.route("/api/solo-odds")
def solo_odds():
    try:
        diff = float(request.args.get("difficulty") or 0)
        ths  = float(request.args.get("ths") or 0)
        horizon = int(request.args.get("h", 86400))
        
        if diff <= 0 or ths <= 0:
            return jsonify({"error": "difficulty and ths must be positive"}), 400
            
        et = expected_time_seconds(diff, ths)
        return jsonify({
            "expected_seconds": et,
            "expected_days": et/86400,
            "p_1d": prob_within_seconds(diff, ths, 86400),
            "p_7d": prob_within_seconds(diff, ths, 86400*7),
            "p_30d": prob_within_seconds(diff, ths, 86400*30),
            "p_custom": prob_within_seconds(diff, ths, horizon)
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/api/bestshare-history")
def bestshare_history():
    addr = (request.args.get("address") or "").strip()
    if not addr:
        return jsonify({"error": "Missing address"}), 400
    
    try:
        history = get_best_share_history(addr, limit=50)
        return jsonify({"history": history})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/price")
def api_price():
    try:
        if time.time() - _prices_cache["stamp"] > 60:
            r = requests.get(
                "https://api.coingecko.com/api/v3/simple/price",
                params={"ids":"bitcoin","vs_currencies":"usd,eur"},
                timeout=8
            )
            r.raise_for_status()
            j = r.json().get("bitcoin", {})
            _prices_cache.update({"eur": j.get("eur"), "usd": j.get("usd"), "stamp": time.time()})
        return jsonify({"eur": _prices_cache["eur"], "usd": _prices_cache["usd"], "cached": True})
    except Exception as e:
        return jsonify({"error":"price_fetch_failed","detail":str(e)}), 502

@app.route("/api/revenue")
def api_revenue():
    try:
        ths = float(request.args.get("ths", "0"))
        difficulty = float(request.args.get("difficulty", "0"))
        subsidy = float(request.args.get("subsidy_btc", "3.125"))
        pool_fee = float(request.args.get("pool_fee", "2.0"))
        if ths <= 0 or difficulty <= 0:
            return jsonify({"error":"bad_inputs"}), 400
        et = expected_time_seconds(difficulty, ths)
        btc_per_day = subsidy / (et / 86400.0)
        btc_per_day_net = btc_per_day * (1 - pool_fee/100.0)
        return jsonify({
            "expected_seconds": et,
            "expected_days_per_block": et/86400.0,
            "btc_per_day_gross": btc_per_day,
            "btc_per_day_net": btc_per_day_net
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/api/pool/<pool>/summary")
def pool_summary(pool):
    adapter = get_adapter(pool)
    if not adapter:
        return jsonify({"error": "unknown_pool"}), 404
    try:
        return jsonify(adapter.summary())
    except Exception as e:
        return jsonify({"error": "upstream", "detail": str(e)}), 502

@app.route("/api/pool/<pool>/user")
def pool_user(pool):
    adapter = get_adapter(pool)
    if not adapter:
        return jsonify({"error": "unknown_pool"}), 404
    address = (request.args.get("address") or "").strip()
    try:
        data = adapter.user(address)
        
        current_best = data.get("bestshare")
        new_pb = False
        
        if current_best is not None and isinstance(current_best, (int, float)) and current_best > 0:
            last_best = get_last_best_share(address)
            if last_best is None or current_best > last_best.value:
                save_best_share(address, current_best)
                new_pb = True
        
        data["newBest"] = new_pb
        return jsonify(data)
    except ValueError as ve:
        return jsonify({"error": "bad_request", "detail": str(ve)}), 400
    except Exception as e:
        return jsonify({"error": "upstream", "detail": str(e)}), 502

@app.route("/api/user")
def api_user():
    addr = (request.args.get("address") or "").strip()
    if not addr:
        return jsonify({"error": "Missing address"}), 400

    try:
        raw = fetch_ckpool_user(addr)
        now = int(time.time())

        def age(sec):
            if not sec:
                return None
            return max(0, now - int(sec))

        current_best = raw.get("bestshare", 0)
        new_pb = False
        
        if current_best and current_best > 0:
            last_best = get_last_best_share(addr)
            if last_best is None or current_best > last_best.value:
                save_best_share(addr, current_best)
                new_pb = True

        data = {
            "address": addr,
            "hashrate": {
                "1m": raw.get("hashrate1m"),
                "5m": raw.get("hashrate5m"),
                "1hr": raw.get("hashrate1hr"),
                "1d": raw.get("hashrate1d"),
                "7d": raw.get("hashrate7d"),
            },
            "workers": raw.get("workers"),
            "shares": raw.get("shares"),
            "bestshare": raw.get("bestshare"),
            "bestever": raw.get("bestever"),
            "lastshare": {"unix": raw.get("lastshare"), "age_seconds": age(raw.get("lastshare"))},
            "authorised": {"unix": raw.get("authorised"), "age_seconds": age(raw.get("authorised"))},
            "worker": raw.get("worker", []),
            "newBest": new_pb
        }
        return jsonify(data)
    except requests.HTTPError as e:
        return jsonify({"error": "Upstream error", "detail": str(e)}), 502
    except Exception as e:
        return jsonify({"error": "Server error", "detail": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
