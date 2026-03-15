// ==================== DATA STORE ====================
let trades = [];
let strategies = [
  { id: 1, name: 'Liquidity Sweep', description: 'Sweep of key liquidity levels before reversal', rules: '1. Identify equal highs/lows\n2. Wait for liquidity sweep\n3. Enter on retest with confirmation', checklist: ['Market structure break', 'Liquidity sweep', 'FVG present', 'Entry confirmation'], tags: ['ICT', 'Liquidity', 'Reversal'] },
  { id: 2, name: 'Breakout & Retest', description: 'Classic breakout strategy with retest confirmation', rules: '1. Identify key support/resistance\n2. Wait for clean breakout\n3. Enter on retest of broken level', checklist: ['Key level identified', 'Strong breakout', 'Retest confirmed', 'Volume present'], tags: ['Breakout', 'Support/Resistance'] },
  { id: 3, name: 'Gap Fill', description: 'Trading gaps at market open', rules: '1. Identify gap at open\n2. Wait for initial move\n3. Enter on gap fill setup', checklist: ['Gap identified', 'Direction confirmed', 'Entry signal'], tags: ['Gap', 'Opening Range'] }
];

let editingTradeId = null;
let editingStrategyId = null;
let currentFilter = 'all';
let searchQuery = '';
let setupFilter = 'all';
let sessionFilter = 'all';

let equityChart, weeklyChart, setupWinRateChart, sessionWinRateChart;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  initSampleData();
  initNavigation();
  initFilters();
  updateDashboard();
  renderTrades();
  renderStrategies();
  updateSetupDropdowns();
  initCharts();
  renderHeatmap();
});

function initSampleData() {
  trades = [
    { id: 1, date: '2026-03-10', pair: 'EUR/USD', session: 'London', type: 'Buy', setup: 'Liquidity Sweep', strategy: 'ICT', entry: 1.08500, sl: 1.08400, tp: 1.08700, risk: 1, size: '0.50 lots', result: 'Win', rr: '1:2', pl: 200, notes: 'Perfect sweep of Asian lows', screenshot: '' },
    { id: 2, date: '2026-03-11', pair: 'XAU/USD', session: 'New York', type: 'Sell', setup: 'Breakout & Retest', strategy: 'Breakout', entry: 2340.50, sl: 2345.50, tp: 2330.50, risk: 1.5, size: '0.20 lots', result: 'Win', rr: '1:2', pl: 300, notes: 'Gold rejection from daily resistance', screenshot: '' },
    { id: 3, date: '2026-03-12', pair: 'GBP/USD', session: 'London', type: 'Buy', setup: 'Liquidity Sweep', strategy: 'ICT', entry: 1.26500, sl: 1.26350, tp: 1.26800, risk: 1, size: '0.40 lots', result: 'Loss', rr: '1:2', pl: -100, notes: 'Stopped out before move', screenshot: '' },
    { id: 4, date: '2026-03-13', pair: 'BTC/USD', session: 'New York', type: 'Buy', setup: 'Gap Fill', strategy: 'Gap', entry: 72500, sl: 72000, tp: 73500, risk: 2, size: '0.10 BTC', result: 'Win', rr: '1:2', pl: 400, notes: 'Weekly gap fill setup', screenshot: '' },
    { id: 5, date: '2026-03-14', pair: 'NAS100', session: 'New York', type: 'Sell', setup: 'Breakout & Retest', strategy: 'Breakout', entry: 18500, sl: 18580, tp: 18340, risk: 1, size: '1.0 lot', result: 'Win', rr: '1:2', pl: 200, notes: 'Index reversal play', screenshot: '' }
  ];
}

function initNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
  });
}

function switchView(viewName) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === viewName);
  });
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.toggle('active', section.id === 'view-' + viewName);
  });
  const titles = { dashboard: 'Dashboard', journal: 'Trade Journal', strategies: 'Strategy Library', analytics: 'Analytics' };
  document.getElementById('page-title').textContent = titles[viewName] || 'Dashboard';
  if (viewName === 'analytics') updateAnalytics();
  if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function initFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTrades();
    });
  });
}

function handleSearch(event) {
  searchQuery = event.target.value.toLowerCase();
  renderTrades();
}

function filterBySetup() {
  setupFilter = document.getElementById('filter-setup').value;
  renderTrades();
}

function filterBySession() {
  sessionFilter = document.getElementById('filter-session').value;
  renderTrades();
}

// ==================== DASHBOARD ====================
function updateDashboard() {
  const total = trades.length;
  const wins = trades.filter(t => t.result === 'Win').length;
  const losses = trades.filter(t => t.result === 'Loss').length;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : 0;
  const totalPL = trades.reduce((sum, t) => sum + (t.pl || 0), 0);
  const avgRR = calculateAvgRR();

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-month').textContent = trades.filter(t => {
    const d = new Date(t.date);
    const n = new Date();
    return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
  }).length;
  document.getElementById('stat-winrate').textContent = winRate + '%';
  document.getElementById('stat-wins').textContent = wins;
  document.getElementById('stat-losses').textContent = losses;
  document.getElementById('stat-pl').textContent = '$' + totalPL.toLocaleString();
  document.getElementById('stat-pl').className = 'stat-value ' + (totalPL >= 0 ? 'positive' : 'negative');
  document.getElementById('stat-avgrr').textContent = avgRR;

  const setupStats = getSetupStats();
  const bestSetup = Object.entries(setupStats).sort((a, b) => b[1].winRate - a[1].winRate)[0];
  if (bestSetup) {
    document.getElementById('stat-best-setup').textContent = bestSetup[0];
    document.getElementById('stat-best-winrate').textContent = bestSetup[1].winRate + '%';
  }

  document.getElementById('sidebar-streak').textContent = calculateStreak() + ' 🔥';
  document.getElementById('sidebar-winrate').textContent = winRate + '%';

  const streak = calculateWinStreak();
  document.getElementById('win-streak').textContent = streak.current;
  document.getElementById('best-streak').textContent = streak.best;
  document.getElementById('drawdown').textContent = calculateDrawdown() + '%';

  updateCharts();
}

function calculateAvgRR() {
  const rrTrades = trades.filter(t => t.rr);
  if (rrTrades.length === 0) return '0';
  const total = rrTrades.reduce((sum, t) => {
    const parts = t.rr.split(':');
    return sum + (parseFloat(parts[1]) || 0);
  }, 0);
  return (total / rrTrades.length).toFixed(1);
}

function calculateStreak() {
  let streak = 0;
  for (let i = trades.length - 1; i >= 0; i--) {
    if (trades[i].result === 'Win') streak++;
    else break;
  }
  return streak;
}

function calculateWinStreak() {
  let current = 0, best = 0, temp = 0;
  for (let i = trades.length - 1; i >= 0; i--) {
    if (trades[i].result === 'Win') {
      temp++;
      if (i === trades.length - 1) current = temp;
    } else {
      best = Math.max(best, temp);
      temp = 0;
    }
  }
  best = Math.max(best, temp);
  return { current, best };
}

function calculateDrawdown() {
  let peak = 0, maxDrawdown = 0, equity = 0;
  const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
  sorted.forEach(t => {
    equity += t.pl || 0;
    if (equity > peak) peak = equity;
    const dd = ((peak - equity) / (peak || 1)) * 100;
    if (dd > maxDrawdown) maxDrawdown = dd;
  });
  return maxDrawdown.toFixed(1);
}

function getSetupStats() {
  const stats = {};
  trades.forEach(t => {
    if (!stats[t.setup]) stats[t.setup] = { wins: 0, total: 0 };
    stats[t.setup].total++;
    if (t.result === 'Win') stats[t.setup].wins++;
  });
  Object.keys(stats).forEach(s => {
    stats[s].winRate = stats[s].total > 0 ? ((stats[s].wins / stats[s].total) * 100).toFixed(1) : 0;
  });
  return stats;
}

// ==================== CHARTS ====================
function initCharts() {
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a8a9a' } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a8a9a' } }
    }
  };

  equityChart = new Chart(document.getElementById('equityChart').getContext('2d'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        data: [],
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0, 212, 170, 0.1)',
        fill: true, tension: 0.4,
        pointBackgroundColor: '#00d4aa', pointBorderColor: '#00d4aa', pointRadius: 4
      }]
    },
    options: chartOptions
  });

  weeklyChart = new Chart(document.getElementById('weeklyChart').getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      datasets: [{ data: [0, 0, 0, 0, 0], backgroundColor: ['#00d4aa', '#4a9eff', '#a855f7', '#fbbf24', '#ff4757'], borderRadius: 8 }]
    },
    options: chartOptions
  });
}

function updateCharts() {
  const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
  let equity = 0;
  const equityData = sorted.map(t => { equity += t.pl || 0; return equity; });
  equityChart.data.labels = sorted.map(t => t.date);
  equityChart.data.datasets[0].data = equityData;
  equityChart.update();

  const weeklyPL = [0, 0, 0, 0, 0];
  trades.forEach(t => {
    const day = new Date(t.date).getDay();
    if (day >= 1 && day <= 5) weeklyPL[day - 1] += t.pl || 0;
  });
  weeklyChart.data.datasets[0].data = weeklyPL;
  weeklyChart.update();
}

function renderHeatmap() {
  const grid = document.getElementById('heatmap-grid');
  grid.innerHTML = '';
  for (let i = 0; i < 35; i++) {
    const day = document.createElement('div');
    day.className = 'heatmap-day';
    const perf = Math.random();
    if (perf < 0.2) day.style.background = 'rgba(255, 71, 87, 0.3)';
    else if (perf < 0.35) day.style.background = 'rgba(255, 71, 87, 0.1)';
    else if (perf < 0.5) day.style.background = 'rgba(255, 255, 255, 0.05)';
    else if (perf < 0.7) day.style.background = 'rgba(0, 212, 170, 0.1)';
    else if (perf < 0.85) day.style.background = 'rgba(0, 212, 170, 0.3)';
    else day.style.background = 'rgba(0, 212, 170, 0.6)';
    grid.appendChild(day);
  }
}

// ==================== TRADES TABLE ====================
function renderTrades() {
  const tbody = document.getElementById('trades-table');
  let filtered = [...trades];
  if (currentFilter !== 'all') filtered = filtered.filter(t => t.result === currentFilter);
  if (setupFilter !== 'all') filtered = filtered.filter(t => t.setup === setupFilter);
  if (sessionFilter !== 'all') filtered = filtered.filter(t => t.session === sessionFilter);
  if (searchQuery) {
    filtered = filtered.filter(t =>
      (t.pair && t.pair.toLowerCase().includes(searchQuery)) ||
      (t.setup && t.setup.toLowerCase().includes(searchQuery)) ||
      (t.notes && t.notes.toLowerCase().includes(searchQuery))
    );
  }
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="13"><div class="empty-state"><div class="empty-icon">📭</div><div class="empty-title">No trades found</div><div class="empty-text">Start logging your trades to see them here</div></div></td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(trade => `
    <tr>
      <td>${formatDate(trade.date)}</td>
      <td><strong>${trade.pair}</strong></td>
      <td>${trade.session}</td>
      <td><span class="tag ${trade.type === 'Buy' ? 'tag-win' : 'tag-loss'}">${trade.type}</span></td>
      <td><span class="tag tag-setup">${trade.setup}</span></td>
      <td>${trade.entry}</td>
      <td>${trade.sl}</td>
      <td>${trade.tp}</td>
      <td>${trade.risk}%</td>
      <td>${trade.rr}</td>
      <td><span class="tag tag-${(trade.result || '').toLowerCase()}">${trade.result}</span></td>
      <td class="${trade.pl >= 0 ? 'profit-positive' : 'profit-negative'}">$${trade.pl}</td>
      <td>
        <button class="action-btn" onclick="viewTrade(${trade.id})" title="View">👁️</button>
        <button class="action-btn" onclick="editTrade(${trade.id})" title="Edit">✏️</button>
        <button class="action-btn delete" onclick="deleteTrade(${trade.id})" title="Delete">🗑️</button>
      </td>
    </tr>
  `).join('');
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ==================== TRADE MODAL ====================
function openTradeModal(trade = null) {
  editingTradeId = trade ? trade.id : null;
  document.querySelector('#trade-modal .modal-title').textContent = trade ? 'Edit Trade' : 'New Trade Entry';
  if (trade) {
    document.getElementById('trade-date').value = trade.date;
    document.getElementById('trade-pair').value = trade.pair;
    document.getElementById('trade-session').value = trade.session;
    document.getElementById('trade-type').value = trade.type;
    document.getElementById('trade-setup').value = trade.setup;
    document.getElementById('trade-strategy').value = trade.strategy || '';
    document.getElementById('trade-entry').value = trade.entry;
    document.getElementById('trade-sl').value = trade.sl;
    document.getElementById('trade-tp').value = trade.tp;
    document.getElementById('trade-risk').value = trade.risk;
    document.getElementById('trade-size').value = trade.size || '';
    document.getElementById('trade-result').value = trade.result;
    document.getElementById('trade-rr').value = trade.rr;
    document.getElementById('trade-pl').value = trade.pl != null ? trade.pl : '';
    document.getElementById('trade-notes').value = trade.notes || '';
  } else {
    document.getElementById('trade-form').reset();
    document.getElementById('trade-date').value = new Date().toISOString().split('T')[0];
  }
  document.getElementById('trade-modal').classList.add('active');
}

function closeTradeModal() {
  document.getElementById('trade-modal').classList.remove('active');
  editingTradeId = null;
}

function saveTrade() {
  const entry = parseFloat(document.getElementById('trade-entry').value);
  const sl = parseFloat(document.getElementById('trade-sl').value);
  const tp = parseFloat(document.getElementById('trade-tp').value);
  const riskDistance = Math.abs(entry - sl);
  const rewardDistance = Math.abs(tp - entry);
  const rr = '1:' + (rewardDistance / riskDistance).toFixed(1);

  const trade = {
    id: editingTradeId || Date.now(),
    date: document.getElementById('trade-date').value,
    pair: document.getElementById('trade-pair').value,
    session: document.getElementById('trade-session').value,
    type: document.getElementById('trade-type').value,
    setup: document.getElementById('trade-setup').value,
    strategy: document.getElementById('trade-strategy').value,
    entry: entry, sl: sl, tp: tp,
    risk: parseFloat(document.getElementById('trade-risk').value),
    size: document.getElementById('trade-size').value,
    result: document.getElementById('trade-result').value,
    rr: rr,
    pl: parseFloat(document.getElementById('trade-pl').value) || 0,
    notes: document.getElementById('trade-notes').value,
    screenshot: (document.getElementById('screenshot-preview').src || '').slice(0, 5) === 'data:' ? document.getElementById('screenshot-preview').src : ''
  };

  if (editingTradeId) {
    const idx = trades.findIndex(t => t.id === editingTradeId);
    trades[idx] = trade;
  } else trades.push(trade);

  closeTradeModal();
  renderTrades();
  updateDashboard();
  showToast('Trade saved successfully!', 'success');
}

function editTrade(id) {
  openTradeModal(trades.find(t => t.id === id));
}

function deleteTrade(id) {
  if (confirm('Are you sure you want to delete this trade?')) {
    trades = trades.filter(t => t.id !== id);
    renderTrades();
    updateDashboard();
    showToast('Trade deleted', 'success');
  }
}

function viewTrade(id) {
  const trade = trades.find(t => t.id === id);
  document.getElementById('trade-detail-body').innerHTML = `
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Date</label><div style="font-size: 16px;">${trade.date}</div></div>
      <div class="form-group"><label class="form-label">Pair</label><div style="font-size: 16px;">${trade.pair}</div></div>
      <div class="form-group"><label class="form-label">Session</label><div style="font-size: 16px;">${trade.session}</div></div>
      <div class="form-group"><label class="form-label">Type</label><div style="font-size: 16px;">${trade.type}</div></div>
      <div class="form-group"><label class="form-label">Setup</label><div style="font-size: 16px;">${trade.setup}</div></div>
      <div class="form-group"><label class="form-label">Entry</label><div style="font-size: 16px;">${trade.entry}</div></div>
      <div class="form-group"><label class="form-label">Stop Loss</label><div style="font-size: 16px;">${trade.sl}</div></div>
      <div class="form-group"><label class="form-label">Take Profit</label><div style="font-size: 16px;">${trade.tp}</div></div>
      <div class="form-group"><label class="form-label">Risk</label><div style="font-size: 16px;">${trade.risk}%</div></div>
      <div class="form-group"><label class="form-label">R:R</label><div style="font-size: 16px;">${trade.rr}</div></div>
      <div class="form-group"><label class="form-label">Result</label><div style="font-size: 16px;"><span class="tag tag-${(trade.result || '').toLowerCase()}">${trade.result}</span></div></div>
      <div class="form-group"><label class="form-label">P/L</label><div style="font-size: 16px;" class="${trade.pl >= 0 ? 'profit-positive' : 'profit-negative'}">$${trade.pl}</div></div>
      <div class="form-group full-width"><label class="form-label">Notes</label><div style="font-size: 14px; color: var(--text-secondary);">${trade.notes || 'No notes'}</div></div>
    </div>
  `;
  document.getElementById('trade-detail-modal').classList.add('active');
}

function closeTradeDetailModal() {
  document.getElementById('trade-detail-modal').classList.remove('active');
}

function handleScreenshot(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const preview = document.getElementById('screenshot-preview');
      preview.src = e.target.result;
      preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }
}

// ==================== STRATEGIES ====================
function renderStrategies() {
  const grid = document.getElementById('strategies-grid');
  if (strategies.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;"><div class="empty-icon">🎯</div><div class="empty-title">No strategies yet</div><div class="empty-text">Create your first trading setup to start tracking performance</div></div>';
    return;
  }
  const stats = getSetupStats();
  grid.innerHTML = strategies.map(s => {
    const stat = stats[s.name] || { wins: 0, total: 0, winRate: 0 };
    return `
      <div class="glass strategy-card" onclick="viewStrategy(${s.id})">
        <div class="strategy-header">
          <div class="strategy-name">${s.name}</div>
          <button class="action-btn" onclick="event.stopPropagation(); deleteStrategy(${s.id})" title="Delete">🗑️</button>
        </div>
        <p style="color: var(--text-secondary); font-size: 14px;">${s.description}</p>
        <div class="strategy-tags">${(s.tags || []).map(tag => '<span class="strategy-tag">' + tag + '</span>').join('')}</div>
        <div class="strategy-stats">
          <div class="strategy-stat"><div class="strategy-stat-value">${stat.total}</div><div class="strategy-stat-label">Trades</div></div>
          <div class="strategy-stat"><div class="strategy-stat-value" style="color: ${stat.winRate >= 50 ? 'var(--accent-green)' : 'var(--accent-red)'};">${stat.winRate}%</div><div class="strategy-stat-label">Win Rate</div></div>
          <div class="strategy-stat"><div class="strategy-stat-value">${stat.wins}</div><div class="strategy-stat-label">Wins</div></div>
        </div>
      </div>
    `;
  }).join('');
}

function openStrategyModal(strategy = null) {
  editingStrategyId = strategy ? strategy.id : null;
  document.querySelector('#strategy-modal .modal-title').textContent = strategy ? 'Edit Strategy' : 'New Strategy';
  if (strategy) {
    document.getElementById('strategy-name').value = strategy.name;
    document.getElementById('strategy-description').value = strategy.description || '';
    document.getElementById('strategy-rules').value = strategy.rules || '';
    document.getElementById('strategy-checklist').value = Array.isArray(strategy.checklist) ? strategy.checklist.join('\n') : (strategy.checklist || '');
    document.getElementById('strategy-tags').value = (strategy.tags || []).join(', ');
  } else document.getElementById('strategy-form').reset();
  document.getElementById('strategy-modal').classList.add('active');
}

function closeStrategyModal() {
  document.getElementById('strategy-modal').classList.remove('active');
  editingStrategyId = null;
}

function saveStrategy() {
  const checklistRaw = document.getElementById('strategy-checklist').value;
  const checklist = checklistRaw.split('\n').map(c => c.replace(/^[☐✓]\s*/, '').trim()).filter(c => c);
  const strategy = {
    id: editingStrategyId || Date.now(),
    name: document.getElementById('strategy-name').value,
    description: document.getElementById('strategy-description').value,
    rules: document.getElementById('strategy-rules').value,
    checklist: checklist,
    tags: document.getElementById('strategy-tags').value.split(',').map(t => t.trim()).filter(t => t)
  };
  if (editingStrategyId) {
    const idx = strategies.findIndex(s => s.id === editingStrategyId);
    strategies[idx] = strategy;
  } else strategies.push(strategy);
  closeStrategyModal();
  renderStrategies();
  updateSetupDropdowns();
  showToast('Strategy saved!', 'success');
}

function deleteStrategy(id) {
  if (confirm('Are you sure you want to delete this strategy?')) {
    strategies = strategies.filter(s => s.id !== id);
    renderStrategies();
    updateSetupDropdowns();
    showToast('Strategy deleted', 'success');
  }
}

function viewStrategy(id) {
  const s = strategies.find(x => x.id === id);
  const body = document.getElementById('strategy-detail-body');
  body.innerHTML = `
    <div style="margin-bottom: 20px;">
      <h3 style="font-size: 14px; color: var(--text-muted); margin-bottom: 8px;">Description</h3>
      <p style="color: var(--text-secondary);">${s.description || 'No description'}</p>
    </div>
    <div style="margin-bottom: 20px;">
      <h3 style="font-size: 14px; color: var(--text-muted); margin-bottom: 8px;">Rules</h3>
      <pre style="color: var(--text-secondary); white-space: pre-wrap; font-family: inherit;">${s.rules || 'No rules defined'}</pre>
    </div>
    <div style="margin-bottom: 20px;">
      <h3 style="font-size: 14px; color: var(--text-muted); margin-bottom: 12px;">Entry Checklist</h3>
      <ul class="checklist">
        ${(s.checklist || []).map(item => '<li class="checklist-item"><div class="checklist-checkbox"></div><span class="checklist-text">' + item + '</span></li>').join('')}
      </ul>
    </div>
    <div>
      <h3 style="font-size: 14px; color: var(--text-muted); margin-bottom: 8px;">Tags</h3>
      <div class="strategy-tags">${(s.tags || []).map(tag => '<span class="strategy-tag">' + tag + '</span>').join('')}</div>
    </div>
  `;
  document.getElementById('detail-strategy-name').textContent = s.name;
  document.getElementById('strategy-detail-modal').classList.add('active');
  body.querySelectorAll('.checklist-item').forEach(item => {
    item.addEventListener('click', () => item.classList.toggle('checked'));
  });
}

function closeStrategyDetailModal() {
  document.getElementById('strategy-detail-modal').classList.remove('active');
}

function updateSetupDropdowns() {
  const options = strategies.map(s => '<option value="' + s.name + '">' + s.name + '</option>').join('');
  document.getElementById('trade-setup').innerHTML = '<option value="">Select setup...</option>' + options;
  document.getElementById('filter-setup').innerHTML = '<option value="all">All Setups</option>' + options;
}

// ==================== ANALYTICS ====================
function updateAnalytics() {
  const setupStats = getSetupStats();
  const setupCtx = document.getElementById('setupWinRateChart').getContext('2d');
  if (setupWinRateChart) setupWinRateChart.destroy();
  setupWinRateChart = new Chart(setupCtx, {
    type: 'bar',
    data: {
      labels: Object.keys(setupStats),
      datasets: [{ data: Object.values(setupStats).map(x => parseFloat(x.winRate)), backgroundColor: ['#00d4aa', '#4a9eff', '#a855f7', '#fbbf24', '#ff4757'], borderRadius: 8 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a8a9a' } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a8a9a' }, max: 100 } } }
  });

  const sessionStats = getSessionStats();
  const sessionCtx = document.getElementById('sessionWinRateChart').getContext('2d');
  if (sessionWinRateChart) sessionWinRateChart.destroy();
  sessionWinRateChart = new Chart(sessionCtx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(sessionStats),
      datasets: [{ data: Object.values(sessionStats).map(x => x.total), backgroundColor: ['#00d4aa', '#4a9eff', '#a855f7'], borderWidth: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#8a8a9a', padding: 20 } } } }
  });

  const instrumentStats = getInstrumentStats();
  document.getElementById('instrument-analytics').innerHTML = Object.entries(instrumentStats).map(([inst, data]) =>
    '<div class="analytics-bar"><div class="analytics-bar-label">' + inst + '</div><div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:' + data.winRate + '%;background:' + (data.winRate >= 50 ? 'var(--accent-green)' : 'var(--accent-red)') + '"></div></div><div class="analytics-bar-value" style="color:' + (data.winRate >= 50 ? 'var(--accent-green)' : 'var(--accent-red)') + '">' + data.winRate + '%</div></div>'
  ).join('');

  const riskAnalysis = calculateRiskAnalysis();
  document.getElementById('risk-analytics').innerHTML = `
    <div style="margin-bottom: 16px;"><div style="font-size: 12px; color: var(--text-muted);">Avg Risk Per Trade</div><div style="font-size: 24px; font-weight: 700;">${riskAnalysis.avgRisk}%</div></div>
    <div style="margin-bottom: 16px;"><div style="font-size: 12px; color: var(--text-muted);">Total Risk Taken</div><div style="font-size: 24px; font-weight: 700;">${riskAnalysis.totalRisk}%</div></div>
    <div><div style="font-size: 12px; color: var(--text-muted);">Max Single Risk</div><div style="font-size: 24px; font-weight: 700;">${riskAnalysis.maxRisk}%</div></div>
  `;

  const monthlyStats = getMonthlyStats();
  const monthlyEntries = Object.entries(monthlyStats).slice(-6);
  document.getElementById('monthly-analytics').innerHTML = monthlyEntries.length ? monthlyEntries.map(([month, data]) =>
    '<div class="analytics-bar"><div class="analytics-bar-label">' + month + '</div><div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:' + Math.min(data.winRate, 100) + '%;background:' + (data.winRate >= 50 ? 'var(--accent-green)' : 'var(--accent-red)') + '"></div></div><div class="analytics-bar-value" style="color:' + (data.winRate >= 50 ? 'var(--accent-green)' : 'var(--accent-red)') + '">' + data.winRate + '%</div></div>'
  ).join('') : '<div style="color: var(--text-muted); text-align: center; padding: 20px;">No data yet</div>';

  const dist = { wins: trades.filter(t => t.result === 'Win').length, losses: trades.filter(t => t.result === 'Loss').length, breakevens: trades.filter(t => t.result === 'BE').length };
  document.getElementById('distribution-analytics').innerHTML = `
    <div style="display: flex; gap: 20px; margin-bottom: 16px;">
      <div style="text-align: center; flex: 1;"><div style="font-size: 28px; font-weight: 700; color: var(--accent-green);">${dist.wins}</div><div style="font-size: 12px; color: var(--text-muted);">Wins</div></div>
      <div style="text-align: center; flex: 1;"><div style="font-size: 28px; font-weight: 700; color: var(--accent-red);">${dist.losses}</div><div style="font-size: 12px; color: var(--text-muted);">Losses</div></div>
      <div style="text-align: center; flex: 1;"><div style="font-size: 28px; font-weight: 700; color: var(--accent-blue);">${dist.breakevens}</div><div style="font-size: 12px; color: var(--text-muted);">Breakeven</div></div>
    </div>
  `;
}

function getSessionStats() {
  const stats = { Asia: { total: 0, wins: 0 }, London: { total: 0, wins: 0 }, 'New York': { total: 0, wins: 0 } };
  trades.forEach(t => {
    if (stats[t.session]) { stats[t.session].total++; if (t.result === 'Win') stats[t.session].wins++; }
  });
  return stats;
}

function getInstrumentStats() {
  const stats = {};
  trades.forEach(t => {
    const type = (t.pair && t.pair.includes('USD')) ? 'Forex' : (t.pair && t.pair.includes('XAU')) ? 'Gold' : (t.pair && (t.pair.includes('BTC') || t.pair.includes('ETH'))) ? 'Crypto' : 'Indices';
    if (!stats[type]) stats[type] = { total: 0, wins: 0 };
    stats[type].total++;
    if (t.result === 'Win') stats[type].wins++;
  });
  Object.keys(stats).forEach(k => { stats[k].winRate = stats[k].total > 0 ? ((stats[k].wins / stats[k].total) * 100).toFixed(1) : 0; });
  return stats;
}

function calculateRiskAnalysis() {
  const risks = trades.map(t => t.risk);
  return {
    avgRisk: risks.length > 0 ? (risks.reduce((a, b) => a + b, 0) / risks.length).toFixed(2) : 0,
    totalRisk: risks.reduce((a, b) => a + b, 0).toFixed(1),
    maxRisk: risks.length > 0 ? Math.max.apply(null, risks).toFixed(1) : 0
  };
}

function getMonthlyStats() {
  const stats = {};
  trades.forEach(t => {
    const month = new Date(t.date).toLocaleString('en-US', { month: 'short', year: 'numeric' });
    if (!stats[month]) stats[month] = { total: 0, wins: 0, pl: 0 };
    stats[month].total++;
    stats[month].pl += t.pl || 0;
    if (t.result === 'Win') stats[month].wins++;
  });
  Object.keys(stats).forEach(k => { stats[k].winRate = stats[k].total > 0 ? ((stats[k].wins / stats[k].total) * 100).toFixed(1) : 0; });
  return stats;
}

// ==================== EXPORT ====================
function exportToCSV() {
  if (trades.length === 0) { showToast('No trades to export', 'error'); return; }
  const headers = ['Date', 'Pair', 'Session', 'Type', 'Setup', 'Strategy', 'Entry', 'SL', 'TP', 'Risk%', 'Size', 'Result', 'R:R', 'P/L', 'Notes'];
  const rows = trades.map(t => [t.date, t.pair, t.session, t.type, t.setup, t.strategy, t.entry, t.sl, t.tp, t.risk, t.size, t.result, t.rr, t.pl, '"' + (t.notes || '') + '"']);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'trading-journal-' + new Date().toISOString().split('T')[0] + '.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported successfully!', 'success');
}

function showToast(message, type) {
  type = type || 'success';
  document.getElementById('toast-message').textContent = message;
  document.getElementById('toast-icon').textContent = type === 'success' ? '✓' : '✕';
  document.getElementById('toast').className = 'toast show ' + type;
  setTimeout(function() { document.getElementById('toast').classList.remove('show'); }, 3000);
}

document.getElementById('trade-entry').addEventListener('input', calculateRR);
document.getElementById('trade-sl').addEventListener('input', calculateRR);
document.getElementById('trade-tp').addEventListener('input', calculateRR);

function calculateRR() {
  const entry = parseFloat(document.getElementById('trade-entry').value);
  const sl = parseFloat(document.getElementById('trade-sl').value);
  const tp = parseFloat(document.getElementById('trade-tp').value);
  if (entry && sl && tp) {
    const riskDistance = Math.abs(entry - sl);
    const rewardDistance = Math.abs(tp - entry);
    document.getElementById('trade-rr').value = '1:' + (rewardDistance / riskDistance).toFixed(1);
  }
}
