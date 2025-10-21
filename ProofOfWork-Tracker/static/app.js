Chart.defaults.color = '#ffffff';
Chart.defaults.font.size = 13;
Chart.defaults.plugins.legend.labels.color = '#ffffff';

const addrInput = document.getElementById("addr");
const loadBtn   = document.getElementById("loadBtn");
const autoBox   = document.getElementById("auto");
const poolSelect = document.getElementById("poolSelect");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const watchlistSelect = document.getElementById("watchlistSelect");
const addToWatchlistBtn = document.getElementById("addToWatchlist");
let timer = null;
let chart = null;
let bestShareChart = null;
let blockData = null;
let countdownTimer = null;
let networkData = null;
let currentHashrateTH = null;

// Watchlist Management
function getWatchlist(){
  const saved = localStorage.getItem("watchlist");
  return saved ? JSON.parse(saved) : [];
}

function saveWatchlist(list){
  localStorage.setItem("watchlist", JSON.stringify(list));
}

function updateWatchlistUI(){
  const list = getWatchlist();
  watchlistSelect.innerHTML = '<option value="">Watchlist...</option>';
  list.forEach((item, idx) => {
    const opt = document.createElement("option");
    opt.value = item.address;
    opt.textContent = `${item.label || item.address.substring(0, 12) + '...'}`;
    watchlistSelect.appendChild(opt);
  });
}

function addToWatchlist(){
  const addr = addrInput.value.trim();
  if (!addr) {
    alert("Please enter a Bitcoin address first");
    return;
  }
  const list = getWatchlist();
  if (list.some(item => item.address === addr)) {
    alert("This address is already in your watchlist");
    return;
  }
  const label = prompt("Enter a label for this address (optional):", addr.substring(0, 12) + "...");
  list.push({ address: addr, label: label || "" });
  saveWatchlist(list);
  updateWatchlistUI();
}

function loadFromWatchlist(e){
  const addr = e.target.value;
  if (addr) {
    addrInput.value = addr;
    savePrefs();
    loadData();
  }
}

addToWatchlistBtn.addEventListener("click", addToWatchlist);
watchlistSelect.addEventListener("change", loadFromWatchlist);
updateWatchlistUI();

// Theme Management
function initTheme(){
  const saved = localStorage.getItem("theme") || "dark";
  if (saved === "light") {
    document.body.classList.add("light-theme");
    themeIcon.textContent = "☀️";
  } else {
    themeIcon.textContent = "🌙";
  }
}

function toggleTheme(){
  const isLight = document.body.classList.toggle("light-theme");
  themeIcon.textContent = isLight ? "☀️" : "🌙";
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

themeToggle.addEventListener("click", toggleTheme);
initTheme();

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/static/sw.js')
      .then(reg => console.log('Service Worker registered'))
      .catch(err => console.log('Service Worker registration failed:', err));
  });
}

function savePrefs(){
  localStorage.setItem("mining_addr", addrInput.value.trim());
  localStorage.setItem("mining_auto", autoBox.checked ? "1" : "0");
  localStorage.setItem("mining_pool", poolSelect.value);
}
function readPrefs(){
  const a = localStorage.getItem("mining_addr");
  const au = localStorage.getItem("mining_auto");
  const p = localStorage.getItem("mining_pool") || "ckpool";
  
  // Demo mode: if first visit (no saved address), prefill with demo address and enable auto-refresh
  if (!a) {
    addrInput.value = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
    autoBox.checked = true;
    // Save demo preferences so user knows it's prefilled
    localStorage.setItem("mining_addr", addrInput.value);
    localStorage.setItem("mining_auto", "1");
  } else {
    addrInput.value = a;
  }
  
  if (au !== null) autoBox.checked = au === "1";
  if (p) poolSelect.value = p;
}
readPrefs();

const LS = {
  kwh: "rev_kwh",
  watt: "rev_watt",
  fee: "rev_fee",
  hw: "rev_hw",
  country: "rev_country"
};

function loadRevPrefs(){
  if (localStorage.getItem(LS.kwh)) el("kwhPrice").value = localStorage.getItem(LS.kwh);
  if (localStorage.getItem(LS.watt)) el("wattage").value = localStorage.getItem(LS.watt);
  if (localStorage.getItem(LS.fee)) el("poolFee").value = localStorage.getItem(LS.fee);
  if (localStorage.getItem(LS.hw)) el("hwCost").value = localStorage.getItem(LS.hw);
  if (localStorage.getItem(LS.country)) el("countryKwh").value = localStorage.getItem(LS.country);
}

function saveRevPrefs(){
  localStorage.setItem(LS.kwh, el("kwhPrice").value);
  localStorage.setItem(LS.watt, el("wattage").value);
  localStorage.setItem(LS.fee, el("poolFee").value);
  localStorage.setItem(LS.hw, el("hwCost").value);
  localStorage.setItem(LS.country, el("countryKwh").value);
}

function fmtAgo(sec){
  if (sec == null) return "—";
  const d = Math.floor(sec/86400); sec%=86400;
  const h = Math.floor(sec/3600); sec%=3600;
  const m = Math.floor(sec/60);
  return `${d?d+"d ":""}${h}h ${m}m ago`;
}
function fmtNum(n){ return n==null ? "—" : new Intl.NumberFormat().format(n); }
function parseHashToTH(str){
  if (!str) return null;
  const cleaned = String(str).trim().replace(/hash(\/s)?/gi, '').trim();
  const m = cleaned.match(/^([\d.]+)\s*([kMGTPE])?$/i);
  if (!m) return Number(cleaned) / 1e12 || null;
  const val = parseFloat(m[1]); 
  const u = (m[2]||"").toUpperCase();
  const mult = {K:1e3, M:1e6, G:1e9, T:1e12, P:1e15, E:1e18}[u] || 1;
  const hps = val * mult;
  return hps / 1e12;
}
function setCard(id, value){ document.getElementById(id).textContent = value; }
const el = id => document.getElementById(id);
const fmt2 = n => (n==null || isNaN(n)) ? "—" : Number(n).toLocaleString(undefined,{maximumFractionDigits:8});
const fmtFiat = n => (n==null || isNaN(n)) ? "—" : n.toLocaleString(undefined,{maximumFractionDigits:2});

function feeClass(satvB){
  if (satvB == null) return "";
  return satvB < 5 ? "low" : satvB < 20 ? "med" : "high";
}

function setPill(id, val){
  const node = el(id);
  node.classList.remove("low","med","high");
  if (val==null) { node.querySelector("span:last-child").textContent = "—"; return; }
  node.classList.add(feeClass(val));
  node.querySelector("span:last-child").textContent = val + " sats";
}

function updateNetworkSummaryCopy({fees, mempool, difficulty}){
  const fast = fees?.fastestFee ?? null;
  const cnt = mempool?.count ?? 0;
  const change = difficulty?.difficultyChange ?? difficulty?.change ?? 0;
  let line = "Bitcoin network activity is normal.";

  if (fast != null && fast < 5 && cnt < 100000 && change < 0){
    line = "The network is calm, transactions are cheap, and mining looks slightly easier next adjustment.";
  } else if (fast != null && fast > 20){
    line = "The network is busy right now—fees are high and blocks are filling quickly.";
  } else if (change > 0){
    line = "Mining difficulty is trending up, making blocks a bit harder to find.";
  }
  el("networkSummary").textContent = line;
}

function celebratePB(){
  if (typeof confetti !== 'undefined') {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      });
    }, 150);
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      });
    }, 300);
  }
}

async function loadBestShareHistory(address){
  try {
    const res = await fetch(`/api/bestshare-history?address=${encodeURIComponent(address)}`);
    const data = await res.json();
    
    if (data.history && data.history.length > 0) {
      document.getElementById("bestShareEmpty").style.display = "none";
      document.getElementById("bestShareChart").style.display = "block";
      
      const labels = data.history.map((h, i) => {
        const date = new Date(h.ts);
        return date.toLocaleDateString();
      });
      const values = data.history.map(h => h.value);
      
      if (bestShareChart) bestShareChart.destroy();
      bestShareChart = new Chart(document.getElementById("bestShareChart"), {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "Best Share",
            data: values,
            borderColor: "#f7931a",
            backgroundColor: "rgba(247, 147, 26, 0.1)",
            tension: 0.3,
            fill: true
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function(value) {
                  if (value >= 1e12) return (value / 1e12).toFixed(1) + 'T';
                  if (value >= 1e9) return (value / 1e9).toFixed(1) + 'B';
                  if (value >= 1e6) return (value / 1e6).toFixed(1) + 'M';
                  return value.toLocaleString();
                }
              }
            }
          }
        }
      });
    } else {
      document.getElementById("bestShareEmpty").style.display = "block";
      document.getElementById("bestShareChart").style.display = "none";
      if (bestShareChart) {
        bestShareChart.destroy();
        bestShareChart = null;
      }
    }
  } catch (e) {
    console.error('Failed to load best share history:', e);
  }
}

async function load(){
  const address = addrInput.value.trim();
  if (!address) { alert("Enter your BTC address"); return; }
  savePrefs();
  
  const pool = poolSelect.value;
  const res = await fetch(`/api/pool/${pool}/user?address=${encodeURIComponent(address)}`);
  const data = await res.json();
  if (!res.ok){ 
    if (data.detail && data.detail.includes("404")) {
      alert("This address has no mining activity on the selected pool. Try a different pool or check if your miner is connected.");
    } else {
      alert(data.detail || data.error || "Unable to fetch mining data. Please try again.");
    }
    return; 
  }

  setCard("h1m",  data.hashrate?.["1m"]  || "—");
  setCard("h5m",  data.hashrate?.["5m"]  || "—");
  setCard("h1h",  data.hashrate?.["1h"]  || "—");
  setCard("h1d",  data.hashrate?.["1d"]  || "—");
  setCard("h7d",  data.hashrate?.["7d"]  || "—");
  setCard("shares",    fmtNum(data.shares));
  setCard("bestshare", fmtNum(Math.round(data.bestshare)));
  setCard("bestever",  fmtNum(Math.round(data.bestever || data.bestshare)));
  
  const lastshareAge = data.lastshare_unix ? Math.max(0, Math.floor(Date.now()/1000) - data.lastshare_unix) : null;
  setCard("lastshare", fmtAgo(lastshareAge));

  const bestDiff = data.bestever || data.bestshare || 0;
  if (bestDiff > 0) {
    const diffStr = bestDiff >= 1e12 ? (bestDiff / 1e12).toFixed(2) + 'T' :
                    bestDiff >= 1e9 ? (bestDiff / 1e9).toFixed(2) + 'B' :
                    bestDiff >= 1e6 ? (bestDiff / 1e6).toFixed(2) + 'M' :
                    fmtNum(Math.round(bestDiff));
    document.getElementById("proximity").textContent = diffStr;
    const blockDiff = 120e12;
    const percentage = ((bestDiff / blockDiff) * 100).toFixed(4);
    document.getElementById("proximityDetail").textContent = 
      `${percentage}% of typical block difficulty (${diffStr} difficulty achieved)`;
  } else {
    document.getElementById("proximity").textContent = "–";
    document.getElementById("proximityDetail").textContent = "No shares found yet";
  }

  const labels = ["1m","5m","1h","1d","7d"];
  const valsTH = [
    parseHashToTH(data.hashrate?.["1m"]),
    parseHashToTH(data.hashrate?.["5m"]),
    parseHashToTH(data.hashrate?.["1h"]),
    parseHashToTH(data.hashrate?.["1d"]),
    parseHashToTH(data.hashrate?.["7d"]),
  ];
  if (chart) chart.destroy();
  chart = new Chart(document.getElementById("rateChart"), {
    type: "bar",
    data: { labels, datasets:[{ label:"TH/s", data: valsTH }]},
    options: { responsive:true, maintainAspectRatio:false, scales:{ y:{ beginAtZero:true } } }
  });

  const tbody = document.getElementById("workerRows");
  tbody.innerHTML = "";
  document.getElementById("workerCount").textContent = data.workers || 0;
  (data.worker || []).forEach(w=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="max-width:360px;overflow:hidden;text-overflow:ellipsis">${w.workername || "—"}</td>
      <td>${w.hashrate1m || "—"}</td>
      <td>${w.hashrate5m || "—"}</td>
      <td>${w.hashrate1hr || "—"}</td>
      <td>${w.hashrate1d || "—"}</td>
      <td>${w.hashrate7d || "—"}</td>
      <td>${fmtNum(w.shares)}</td>
      <td>${fmtNum(Math.round(w.bestshare || 0))}</td>
      <td>${fmtAgo((w.lastshare)? (Date.now()/1000 - w.lastshare) : null)}</td>
    `;
    tbody.appendChild(tr);
  });
  
  currentHashrateTH = parseHashToTH(data.hashrate["1m"]) || parseHashToTH(data.hashrate["5m"]);
  if (currentHashrateTH && networkData) {
    loadSoloOdds();
  }
  
  if (data.newBest) {
    celebratePB();
  }
  
  loadBestShareHistory(address);
  recalcRevenue();
}

async function loadBlockInfo(){
  try {
    const res = await fetch('/api/blocks');
    const data = await res.json();
    blockData = data;
    
    if (data.currentBlockHeight) {
      document.getElementById("blockHeight").textContent = `Block #${data.currentBlockHeight}`;
    }
    
    if (data.lastBlockMiner) {
      document.getElementById("lastWinner").textContent = data.lastBlockMiner;
      document.getElementById("lastWinnerDetail").textContent = 
        `Mined block #${data.currentBlockHeight}`;
    } else {
      document.getElementById("lastWinner").textContent = "–";
      document.getElementById("lastWinnerDetail").textContent = "No data available";
    }
    
    updateCountdown();
  } catch (e) {
    console.error('Failed to load block info:', e);
  }
}

async function renderNetworkHealthFromAPI(){
  try {
    const res = await fetch("/api/network/summary");
    const data = await res.json();
    if (!res.ok) return;
    
    networkData = data;

    // fees pills
    setPill("feeFast", data.fees?.fastestFee);
    setPill("fee30",  data.fees?.halfHourFee ?? data.fees?.halfhourFee ?? null);
    setPill("fee60",  data.fees?.hourFee ?? null);

    // mempool count
    el("memCount").textContent = (data.mempool?.count ?? 0).toLocaleString();

    // difficulty trend
    const chgPct = data.difficulty?.difficultyChange
                ?? data.difficulty?.difficultyChangePercent
                ?? data.difficulty?.changePercent
                ?? data.difficulty?.estimatedChange ?? 0;
    const remaining = data.difficulty?.remainingBlocks ?? data.difficulty?.remaining ?? "—";
    const arrow = (chgPct < 0) ? "🔻" : (chgPct > 0) ? "🔺" : "⏸";
    el("diffArrow").textContent = arrow;
    el("diffPct").textContent = (chgPct? chgPct.toFixed(2): "0.00") + "%";
    el("blocksToAdj").textContent = remaining;

    // estimated block reward
    const est = data.est_block_reward_btc;
    el("estReward").textContent = (est!=null) ? `≈ ${est.toFixed(4)} BTC` : "≈ — BTC";

    // summary sentence
    updateNetworkSummaryCopy(data);

    // cache globally if you already use difficulty elsewhere
    window._netSummary = data;
    
    if (currentHashrateTH && data.current_difficulty) {
      loadSoloOdds();
    }
  } catch (e) {
    console.error('Failed to load network summary:', e);
  }
}

// Keep alias for backwards compatibility
const loadNetworkSummary = renderNetworkHealthFromAPI;

let lastPriceEUR = null;

async function fetchPriceEUR(){
  try{
    const r = await fetch("/api/price");
    const j = await r.json();
    lastPriceEUR = j.eur ?? null;
    
    // Update BTC price display in header
    const btcPriceEl = document.getElementById("btcPriceDisplay");
    if (btcPriceEl && j.usd) {
      btcPriceEl.textContent = `BTC: $${j.usd.toLocaleString(undefined, {maximumFractionDigits: 0})}`;
    }
  }catch(e){ lastPriceEUR = null; }
}

async function fetchRevenue(ths, difficulty, poolFeePct){
  const u = new URLSearchParams({ ths:ths, difficulty:difficulty, pool_fee:poolFeePct || 0.0 });
  const r = await fetch(`/api/revenue?${u.toString()}`);
  return await r.json();
}

async function recalcRevenue(){
  try{
    const ths = parseHashToTH(el("h1m").textContent) || parseHashToTH(el("h5m").textContent);
    if (!ths) return;
    
    if (!networkData || !networkData.current_difficulty) return;
    const difficulty = networkData.current_difficulty;

    const kwh = parseFloat(el("kwhPrice").value || "0");
    const watts = parseFloat(el("wattage").value || "0");
    const poolFee = parseFloat(el("poolFee").value || "0");
    const hwCost = parseFloat(el("hwCost").value || "0");

    await fetchPriceEUR();
    const rev = await fetchRevenue(ths, difficulty, poolFee);
    if (rev.error) return;

    const btcGross = rev.btc_per_day_gross;
    const btcNet   = rev.btc_per_day_net;
    const eurPrice = lastPriceEUR || 0;

    const revDayEur = btcNet * eurPrice;
    const costDayEur = (watts * 24 / 1000) * kwh;
    const profitDay = revDayEur - costDayEur;
    const beDays = (profitDay > 0 && hwCost > 0) ? (hwCost / profitDay) : null;

    el("btcDayGross").textContent = fmt2(btcGross);
    el("btcDayNet").textContent   = fmt2(btcNet);
    el("revDayEUR").textContent   = fmtFiat(revDayEur);
    el("costDayEUR").textContent  = fmtFiat(costDayEur);
    el("profitDayEUR").textContent= fmtFiat(profitDay);
    el("expDaysBlock").textContent= fmtFiat(rev.expected_days_per_block);
    el("breakevenDays").textContent = beDays ? fmtFiat(beDays) : "—";
  }catch(e){
    console.error('Revenue calculation error:', e);
  }
}

let selectedHashrateTH = null;

async function loadSoloOdds(customHashrate = null){
  const hashrate = customHashrate || selectedHashrateTH || currentHashrateTH;
  
  if (!hashrate || !networkData || !networkData.current_difficulty) {
    return;
  }
  
  try {
    const difficulty = networkData.current_difficulty;
    const res = await fetch(`/api/solo-odds?difficulty=${difficulty}&ths=${hashrate}`);
    const data = await res.json();
    
    if (data.expected_days) {
      let timeStr;
      if (data.expected_days > 365) {
        const years = (data.expected_days / 365).toFixed(1);
        timeStr = `${years} years`;
      } else if (data.expected_days > 1) {
        timeStr = `${data.expected_days.toFixed(1)} days`;
      } else if (data.expected_seconds > 3600) {
        const hours = (data.expected_seconds / 3600).toFixed(1);
        timeStr = `${hours} hours`;
      } else {
        const mins = (data.expected_seconds / 60).toFixed(0);
        timeStr = `${mins} minutes`;
      }
      document.getElementById("expectedTime").textContent = timeStr;
    }
    
    if (data.p_1d !== undefined) {
      const prob1d = (data.p_1d * 100).toFixed(4);
      document.getElementById("prob1d").textContent = `${prob1d}%`;
    }
    
    if (data.p_7d !== undefined) {
      const prob7d = (data.p_7d * 100).toFixed(4);
      document.getElementById("prob7d").textContent = `${prob7d}%`;
    }
    
    if (data.p_30d !== undefined) {
      const prob30d = (data.p_30d * 100).toFixed(3);
      document.getElementById("prob30d").textContent = `${prob30d}%`;
    }
    
    // Update summary
    updateOddsSummary(hashrate, data);
  } catch (e) {
    console.error('Failed to load solo odds:', e);
  }
}

function updateOddsSummary(hashrateTH, oddsData){
  const summaryEl = el("oddsSummary");
  if (!summaryEl || !oddsData) return;
  
  const isCustom = selectedHashrateTH !== null;
  const prob30 = oddsData.p_30d * 100;
  
  let summary = "";
  if (prob30 > 50) {
    summary = `With ${hashrateTH} TH/s, you have a good chance of finding a block within 30 days!`;
  } else if (prob30 > 10) {
    summary = `With ${hashrateTH} TH/s, you have a reasonable shot at finding a block in 30 days.`;
  } else if (prob30 > 1) {
    summary = `With ${hashrateTH} TH/s, finding a block is possible but unlikely in the short term.`;
  } else if (prob30 > 0.01) {
    summary = `With ${hashrateTH} TH/s, solo mining is a long-term lottery—consider pool mining.`;
  } else {
    summary = `With ${hashrateTH} TH/s, solo mining success would be incredibly rare. Pool mining recommended.`;
  }
  
  summaryEl.textContent = summary;
}

let lastRefreshTime = 0;

function updateCountdown(){
  if (!blockData || !blockData.currentBlockTime) {
    document.getElementById("blockCountdown").textContent = "--:--";
    return;
  }
  
  const now = Math.floor(Date.now() / 1000);
  const blockTime = blockData.currentBlockTime;
  const avgBlockTime = 600;
  const nextBlockExpected = blockTime + avgBlockTime;
  const remaining = Math.max(0, nextBlockExpected - now);
  
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  document.getElementById("blockCountdown").textContent = 
    `${mins}:${secs.toString().padStart(2, '0')}`;
  
  if (remaining === 0 && (now - lastRefreshTime) > 5) {
    lastRefreshTime = now;
    loadBlockInfo();
  }
}

function startAuto(){
  if (timer) clearInterval(timer);
  if (autoBox.checked) timer = setInterval(load, 15000);
}

function startCountdown(){
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(updateCountdown, 1000);
  updateCountdown();
}

autoBox.addEventListener("change", ()=>{ savePrefs(); startAuto(); });
poolSelect.addEventListener("change", ()=>{ savePrefs(); load(); });
loadBtn.addEventListener("click", load);
document.addEventListener("DOMContentLoaded", ()=> {
  loadRevPrefs();
  ["kwhPrice","wattage","poolFee","hwCost","countryKwh"].forEach(id=>{
    const node = el(id); 
    if(!node) return;
    node.addEventListener("input", ()=>{ 
      if(id==="countryKwh" && node.value) el("kwhPrice").value = node.value; 
      saveRevPrefs(); 
      recalcRevenue(); 
    });
    node.addEventListener("change", ()=>{ 
      if(id==="countryKwh" && node.value) el("kwhPrice").value = node.value; 
      saveRevPrefs(); 
      recalcRevenue(); 
    });
  });
  
  // Hashrate selector for Solo Mining Odds
  const presetSelect = el("hashratePreset");
  const customInput = el("hashrateInput");
  
  if (presetSelect) {
    presetSelect.addEventListener("change", ()=> {
      if (presetSelect.value === "custom") {
        customInput.style.display = "block";
        customInput.focus();
      } else {
        customInput.style.display = "none";
        if (presetSelect.value === "") {
          selectedHashrateTH = null;
        } else {
          selectedHashrateTH = parseFloat(presetSelect.value);
        }
        loadSoloOdds();
      }
    });
  }
  
  if (customInput) {
    customInput.addEventListener("input", ()=> {
      const val = parseFloat(customInput.value);
      if (val > 0) {
        selectedHashrateTH = val;
        loadSoloOdds();
      }
    });
  }
  
  startAuto();
  loadBlockInfo();
  loadNetworkSummary();
  fetchPriceEUR();
  startCountdown();
  setInterval(loadBlockInfo, 30000);
  setInterval(loadNetworkSummary, 60000);
  setInterval(fetchPriceEUR, 60000);
  
  const poolWindowSel = el("poolWindow");
  if (poolWindowSel) {
    poolWindowSel.addEventListener("change", loadPoolShares);
    loadPoolShares();
  }
});

let poolChart = null;

function formatPct(n){
  if (n == null) return "—";
  return (n*100).toLocaleString(undefined,{maximumFractionDigits:2}) + "%";
}

function formatTime(ts){
  if (!ts) return "—";
  const d = new Date(ts*1000);
  return d.toLocaleString();
}

async function loadPoolShares(){
  const windowSel = el("poolWindow");
  if (!windowSel) return;
  const win = windowSel.value || "1w";
  const res = await fetch(`/api/network/pool-shares?window=${encodeURIComponent(win)}`);
  const data = await res.json();
  if (!res.ok || data.error){
    el("poolLegend").innerHTML = `<div class="legendRow"><span class="muted">Failed to load</span></div>`;
    return;
  }

  const items = data.items || [];
  const labels = items.map(x=>x.name);
  const values = items.map(x=>x.share);
  
  console.log('Pool data:', items.length, 'pools', labels);

  const ctx = el("poolShareChart").getContext("2d");
  if (poolChart) poolChart.destroy();
  
  poolChart = new Chart(ctx, {
    type: "pie",
    data: { labels, datasets: [{ data: values }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { 
          display: false
        },
        tooltip: {
          callbacks: {
            label: (item)=> `${item.label}: ${formatPct(item.parsed)}`
          }
        }
      }
    }
  });

  // Create custom HTML legend with all pool names
  const legendEl = el("poolLegend");
  legendEl.style.display = '';
  legendEl.innerHTML = items.map((item, i) => {
    const color = poolChart.data.datasets[0].backgroundColor[i];
    return `
      <div class="legendRow">
        <div class="legendName">
          <span class="dot" style="background-color:${color}"></span>
          <span style="color:#999999">${item.name}</span>
        </div>
        <span style="color:#999999">${formatPct(item.share)}</span>
      </div>
    `;
  }).join('');
  
  el("poolUpdated").textContent = `Updated: ${formatTime(data.updated)} • Window: ${data.window}`;
}

// Donation Section - Copy & QR Code
const FULL_ADDR = "bc1q4t243sc73dj7zwju8xkh7ugz7vu0f4vcxmx2ms";
const btcUriLink = document.getElementById("btcUriLink");
const copyAddrBtn = document.getElementById("copyAddrBtn");

if (btcUriLink) {
  btcUriLink.href = `bitcoin:${FULL_ADDR}`;
}

if (copyAddrBtn) {
  copyAddrBtn.onclick = async () => {
    try { 
      await navigator.clipboard.writeText(FULL_ADDR); 
    } catch (e) {
      console.log("Copy failed", e);
    }
    copyAddrBtn.textContent = "Copied!"; 
    setTimeout(() => copyAddrBtn.textContent = "Copy", 1200);
  };
}

// QR Code generation
window.addEventListener('load', () => {
  if (typeof QRCode !== 'undefined' && document.getElementById("qr")) {
    new QRCode(document.getElementById("qr"), {
      text: `bitcoin:${FULL_ADDR}`, 
      width: 144, 
      height: 144,
      colorDark: "#e7eefc", 
      colorLight: "#0e1520", 
      correctLevel: QRCode.CorrectLevel.M
    });
  }
});
