// --- 1. 3D Status Avatar & Top Notification Banner ---
const statusWidget = document.getElementById('statusWidget');
const statusAvatar = document.getElementById('statusAvatar');
const statusText = document.getElementById('statusText');

const alertBanner = document.getElementById('alertBanner');
const alertIcon = document.getElementById('alertIcon');
const alertTitle = document.getElementById('alertTitle');
const alertDetail = document.getElementById('alertDetail');

const sleepOverlay = document.getElementById('sleepOverlay');
const sleepDot = document.getElementById('sleepDot');
const sleepStatusText = document.getElementById('sleepStatusText');
const autoWakeToggle = document.getElementById('autoWakeToggle');

const AVATAR_STATES = {
  healthy:  { model: './happy.glb', speed: '30deg', label: 'Healthy',  icon: '✓' },
  warning:  { model: './sad.glb',   speed: '15deg', label: 'Degraded', icon: '!' },
  critical: { model: './mad.glb',   speed: '90deg', label: 'Critical', icon: '✕' }
};

let currentAvatarState = 'healthy';

function setSystemHealth(newState, title, detail) {
  const cfg = AVATAR_STATES[newState];

  // Update Top Alert Banner
  alertBanner.className = `alert-banner ${newState}`;
  alertIcon.textContent = cfg.icon;
  alertTitle.textContent = title;
  alertDetail.textContent = detail;

  // Update Sleep Indicator
  sleepDot.className = `sleep-dot ${newState}`;
  sleepStatusText.textContent = `${title} • TAP ANYWHERE TO WAKE`;

  // Auto-wake screen if Critical Alert occurs while sleeping
  if (newState === 'critical' && sleepOverlay.classList.contains('active') && autoWakeToggle.checked) {
    exitSleepMode();
  }

  // Only swap 3D model file if mood state actually changed
  if (newState === currentAvatarState) return;
  currentAvatarState = newState;

  statusAvatar.src = cfg.model;
  statusAvatar.setAttribute('rotation-per-second', cfg.speed);
  statusWidget.className = `status-widget ${newState}`;
  statusText.textContent = cfg.label;
}

// --- 2. View Switching Tabs ---
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));

    btn.classList.add('active');
    document.getElementById(btn.dataset.view).classList.add('active');
  });
});

// --- 3. Homelab & Jellyfin Data ---
const nodes = [
  { id: 'pve-node-01', role: 'Proxmox Primary • i7-13700T', cpu: 28, ram: 54, temp: 46, watts: 34 },
  { id: 'pve-node-02', role: 'Media & GPU • i5-12500T',    cpu: 35, ram: 62, temp: 49, watts: 38 },
  { id: 'pve-node-03', role: 'ZFS NAS & Backup • N100',     cpu: 18, ram: 48, temp: 41, watts: 19 },
  { id: 'rpi-k3s-04',  role: 'K3s Edge & DNS • Pi 5 8GB',   cpu: 22, ram: 41, temp: 44, watts: 8  }
];

const containers = [
  { name: 'jellyfin-hw',     node: 'pve-node-02', status: 'running', cpu: '14.2%', ram: '3.8 GB', uptime: '18d 4h' },
  { name: 'immich-ml',       node: 'pve-node-01', status: 'running', cpu: '8.5%',  ram: '4.2 GB', uptime: '18d 4h' },
  { name: 'qbittorrent-vpn', node: 'pve-node-03', status: 'running', cpu: '4.1%',  ram: '1.1 GB', uptime: '12d 9h' },
  { name: 'arr-stack',       node: 'pve-node-03', status: 'running', cpu: '3.4%',  ram: '1.9 GB', uptime: '12d 9h' },
  { name: 'home-assistant',  node: 'pve-node-01', status: 'running', cpu: '2.8%',  ram: '1.4 GB', uptime: '31d 2h' },
  { name: 'pihole-unbound',  node: 'rpi-k3s-04',  status: 'running', cpu: '1.2%',  ram: '310 MB', uptime: '45d 11h' },
  { name: 'nginx-proxy',     node: 'rpi-k3s-04',  status: 'running', cpu: '0.9%',  ram: '220 MB', uptime: '45d 11h' },
  { name: 'prometheus-node', node: 'pve-node-01', status: 'running', cpu: '1.7%',  ram: '640 MB', uptime: '18d 4h' }
];

let jellyfinSessions = [
  { user: 'alex_admin', device: 'Apple TV 4K (Living Room)', media: 'Dune: Part Two (4K HDR10)', mode: 'Direct Play', bitrate: '28.4 Mbps', progress: '1:14:22 / 2:46:00' },
  { user: 'sarah_m',    device: 'iPad Pro • Jellyfin Swift', media: 'Severance S02E04 (1080p)',   mode: 'Transcode (QSV)', bitrate: '12.0 Mbps', progress: '24:10 / 49:15' },
  { user: 'guest_den',  device: 'Firefox Web • Windows',     media: 'Interstellar (1080p)',       mode: 'Direct Stream', bitrate: '8.0 Mbps', progress: '0:42:05 / 2:49:00' }
];

let activePreset = 'normal';
let selectedNode = null;
let isStreaming = true;

// --- 4. Charts Setup ---
const labels = Array.from({ length: 20 }, (_, i) => `-${20 - i}s`);

function baseChartOptions(yMax) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      y: { min: 0, max: yMax, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#8b949e' } },
      x: { grid: { display: false }, ticks: { color: '#8b949e', maxTicksLimit: 6 } }
    },
    plugins: { legend: { labels: { color: '#e6edf3', boxWidth: 12 } } }
  };
}

const charts = {
  compute: {
    title: 'Compute & Memory Utilization (%)',
    instance: new Chart(document.getElementById('computeChart'), {
      type: 'line',
      data: {
        labels: [...labels],
        datasets: [
          { label: 'CPU %', data: Array(20).fill(26), borderColor: '#58a6ff', backgroundColor: 'rgba(88,166,255,0.12)', fill: true, tension: 0.35 },
          { label: 'RAM %', data: Array(20).fill(51), borderColor: '#a371f7', backgroundColor: 'rgba(163,113,247,0.08)', fill: true, tension: 0.35 }
        ]
      },
      options: baseChartOptions(100)
    })
  },
  io: {
    title: '10GbE Network & ZFS Storage I/O (MB/s)',
    instance: new Chart(document.getElementById('ioChart'), {
      type: 'line',
      data: {
        labels: [...labels],
        datasets: [
          { label: 'Net Throughput (MB/s)', data: Array(20).fill(45), borderColor: '#3fb950', tension: 0.35 },
          { label: 'ZFS Pool I/O (MB/s)',   data: Array(20).fill(82), borderColor: '#d29922', tension: 0.35 }
        ]
      },
      options: baseChartOptions(600)
    })
  },
  jellyfin: {
    title: 'Jellyfin Stream Bitrate (Mbps) & Intel QSV GPU Load (%)',
    instance: new Chart(document.getElementById('jellyfinChart'), {
      type: 'line',
      data: {
        labels: [...labels],
        datasets: [
          { label: 'Stream Bandwidth (Mbps)', data: Array(20).fill(48), borderColor: '#aa5cc3', backgroundColor: 'rgba(170,92,195,0.15)', fill: true, tension: 0.35 },
          { label: 'Intel QSV Decode %',    data: Array(20).fill(22), borderColor: '#00a4dc', tension: 0.35 }
        ]
      },
      options: baseChartOptions(120)
    })
  }
};

// --- 5. Click-to-Enlarge Chart Modal ---
const chartModal = document.getElementById('chartModal');
const modalTitle = document.getElementById('modalChartTitle');
let activeModalChartKey = null;
let modalChartInstance = null;

function openChartModal(chartKey) {
  const source = charts[chartKey];
  if (!source) return;

  activeModalChartKey = chartKey;
  modalTitle.textContent = source.title;
  if (modalChartInstance) modalChartInstance.destroy();

  modalChartInstance = new Chart(document.getElementById('modalCanvas'), {
    type: 'line',
    data: JSON.parse(JSON.stringify(source.instance.data)),
    options: {
      ...baseChartOptions(source.instance.options.scales.y.max),
      plugins: { legend: { labels: { color: '#e6edf3', font: { size: 13 } } } }
    }
  });

  chartModal.showModal();
}

document.querySelectorAll('.chart-card').forEach(card => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('.drag-handle') || e.target.closest('.resize-grip')) return;
    openChartModal(card.dataset.chart);
  });
});

document.getElementById('closeModalBtn').addEventListener('click', () => {
  chartModal.close();
  activeModalChartKey = null;
});

chartModal.addEventListener('click', (e) => {
  if (e.target === chartModal) {
    chartModal.close();
    activeModalChartKey = null;
  }
});

// --- 6. Snap-to-Grid Resizing (cards span whole columns/rows; neighbors reflow) ---
function initResizableBoxes() {
  const saved = JSON.parse(localStorage.getItem('rack_box_spans') || '{}');
  const COLS = 12, MIN_W = 3, MIN_H = 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  document.querySelectorAll('.resizable-box').forEach(box => {
    const id = box.dataset.id;
    const grip = box.querySelector('.resize-grip');
    const grid = box.parentElement;
    if (!grip) return;

    const applySpan = (w, h) => {
      box.style.setProperty('--w', w);
      box.style.setProperty('--h', h);
      box.dataset.curW = w;
      box.dataset.curH = h;
    };

    applySpan(saved[id]?.w ?? box.dataset.w ?? 6, saved[id]?.h ?? box.dataset.h ?? 4);

    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const cs = getComputedStyle(grid);
      const colGap = parseFloat(cs.columnGap);
      const rowGap = parseFloat(cs.rowGap);
      const rowH = parseFloat(cs.gridAutoRows);
      const colW = (grid.clientWidth - colGap * (COLS - 1)) / COLS;

      const startX = e.clientX, startY = e.clientY;
      const startW = box.offsetWidth, startH = box.offsetHeight;

      function onMove(ev) {
        const w = clamp(Math.round((startW + ev.clientX - startX + colGap) / (colW + colGap)), MIN_W, COLS);
        const h = Math.max(MIN_H, Math.round((startH + ev.clientY - startY + rowGap) / (rowH + rowGap)));
        if (w != box.dataset.curW || h != box.dataset.curH) applySpan(w, h);
      }

      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);

        const spans = JSON.parse(localStorage.getItem('rack_box_spans') || '{}');
        spans[id] = { w: +box.dataset.curW, h: +box.dataset.curH };
        localStorage.setItem('rack_box_spans', JSON.stringify(spans));

        // Don't let the mouse-up trigger the "enlarge chart" click
        const swallow = ev => ev.stopPropagation();
        window.addEventListener('click', swallow, true);
        setTimeout(() => window.removeEventListener('click', swallow, true), 50);
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
}

// --- 7. Drag-and-Drop Card Reordering ---
function initSortable(containerId, storageKey) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const savedOrder = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (savedOrder) {
    savedOrder.forEach(id => {
      const item = el.querySelector(`[data-id="${id}"]`);
      if (item) el.appendChild(item);
    });
  }

  new Sortable(el, {
    animation: 180,
    handle: '.drag-handle',
    ghostClass: 'sortable-ghost',
    onEnd: () => {
      const order = Array.from(el.children).map(child => child.dataset.id);
      localStorage.setItem(storageKey, JSON.stringify(order));
    }
  });
}

// --- 8. Settings Panel & Theme Customization ---
const settingsModal = document.getElementById('settingsModal');
const DEFAULT_COLORS = {
  '--bg': '#0b0f17',
  '--surface': '#131926',
  '--accent': '#58a6ff',
  '--healthy': '#2ea043',
  '--warning': '#d29922',
  '--critical': '#f85149'
};

const THEME_PRESETS = {
  midnight: { ...DEFAULT_COLORS },
  oled:     { '--bg': '#000000', '--surface': '#0a0d12', '--accent': '#58a6ff', '--healthy': '#2ea043', '--warning': '#d29922', '--critical': '#f85149' },
  matrix:   { '--bg': '#040b06', '--surface': '#0a180e', '--accent': '#00e676', '--healthy': '#00e676', '--warning': '#ffd600', '--critical': '#ff1744' },
  amber:    { '--bg': '#120d06', '--surface': '#1e160b', '--accent': '#ffb300', '--healthy': '#66bb6a', '--warning': '#ffa726', '--critical': '#ef5350' }
};

const COLOR_INPUTS = {
  '--bg': document.getElementById('pickBg'),
  '--surface': document.getElementById('pickSurface'),
  '--accent': document.getElementById('pickAccent'),
  '--healthy': document.getElementById('pickHealthy'),
  '--warning': document.getElementById('pickWarning'),
  '--critical': document.getElementById('pickCritical')
};

function applyColors(colorMap) {
  Object.entries(colorMap).forEach(([cssVar, hex]) => {
    document.documentElement.style.setProperty(cssVar, hex);
    if (COLOR_INPUTS[cssVar]) COLOR_INPUTS[cssVar].value = hex;
  });

  // Sync primary accent color to Compute CPU chart line
  if (colorMap['--accent']) {
    charts.compute.instance.data.datasets[0].borderColor = colorMap['--accent'];
    charts.compute.instance.update();
  }

  localStorage.setItem('rack_theme_colors', JSON.stringify(colorMap));
}

// Load saved colors on boot
const savedColors = JSON.parse(localStorage.getItem('rack_theme_colors') || 'null');
if (savedColors) applyColors(savedColors);

Object.entries(COLOR_INPUTS).forEach(([cssVar, input]) => {
  input.addEventListener('input', () => {
    const current = JSON.parse(localStorage.getItem('rack_theme_colors') || JSON.stringify(DEFAULT_COLORS));
    current[cssVar] = input.value;
    applyColors(current);
  });
});

document.querySelectorAll('[data-theme]').forEach(btn => {
  btn.addEventListener('click', () => applyColors(THEME_PRESETS[btn.dataset.theme]));
});

document.getElementById('openSettingsBtn').addEventListener('click', () => settingsModal.showModal());
document.getElementById('closeSettingsBtn').addEventListener('click', () => settingsModal.close());

document.getElementById('resetSizesBtn').addEventListener('click', () => {
  localStorage.removeItem('rack_box_spans');
  location.reload();
});

document.getElementById('resetLayoutBtn').addEventListener('click', () => {
  localStorage.removeItem('rack_nodes_order');
  localStorage.removeItem('rack_cluster_order');
  localStorage.removeItem('rack_jf_order');
  location.reload();
});

document.getElementById('resetColorsBtn').addEventListener('click', () => {
  applyColors(DEFAULT_COLORS);
});

// --- 9. Always-On Panel Sleep Mode ---
const sleepFloater = document.getElementById('sleepFloater');
const sleepClock = document.getElementById('sleepClock');
let sleepDriftInterval = null;

function updateSleepClock() {
  const now = new Date();
  sleepClock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function driftSleepFloater() {
  // Subtle position drift (35% to 65%) to prevent OLED burn-in on always-on screens
  const topPct = 35 + Math.random() * 30;
  const leftPct = 35 + Math.random() * 30;
  sleepFloater.style.top = `${topPct}%`;
  sleepFloater.style.left = `${leftPct}%`;
}

function enterSleepMode() {
  updateSleepClock();
  sleepOverlay.classList.add('active');
  sleepOverlay.setAttribute('aria-hidden', 'false');
  sleepDriftInterval = setInterval(() => {
    updateSleepClock();
    driftSleepFloater();
  }, 15000);
}

function exitSleepMode() {
  sleepOverlay.classList.remove('active');
  sleepOverlay.setAttribute('aria-hidden', 'true');
  clearInterval(sleepDriftInterval);
}

document.getElementById('sleepBtn').addEventListener('click', enterSleepMode);
sleepOverlay.addEventListener('click', exitSleepMode);

// --- 10. Render Functions ---
function renderNodes() {
  const grid = document.getElementById('nodesGrid');
  const savedOrder = JSON.parse(localStorage.getItem('rack_nodes_order') || 'null');
  const orderedNodes = savedOrder
    ? [...nodes].sort((a, b) => savedOrder.indexOf(a.id) - savedOrder.indexOf(b.id))
    : nodes;

  grid.innerHTML = orderedNodes.map(node => {
    const barColor = node.cpu > 85 ? 'var(--critical)' : node.cpu > 65 ? 'var(--warning)' : 'var(--accent)';
    const isSelected = selectedNode === node.id ? 'selected' : '';
    return `
      <div class="node-card ${isSelected}" data-id="${node.id}" onclick="toggleNodeFilter(event, '${node.id}')">
        <div class="node-top">
          <div class="drag-title">
            <span class="drag-handle" title="Drag to reorder">⋮⋮</span>
            <div>
              <div class="node-name">${node.id}</div>
              <div class="node-role">${node.role}</div>
            </div>
          </div>
          <span style="font-size:0.74rem; color: var(--muted)">${node.temp}°C • ${node.watts}W</span>
        </div>
        <div class="metric-row"><span>CPU</span><span>${node.cpu}%</span></div>
        <div class="bar-bg"><div class="bar-fill" style="width:${node.cpu}%; background:${barColor}"></div></div>
        <div class="metric-row"><span>RAM</span><span>${node.ram}%</span></div>
        <div class="bar-bg"><div class="bar-fill" style="width:${node.ram}%; background:#a371f7"></div></div>
      </div>
    `;
  }).join('');
}

function renderContainers() {
  const tbody = document.getElementById('containersBody');
  const filtered = selectedNode ? containers.filter(c => c.node === selectedNode) : containers;
  document.getElementById('containerCount').textContent = `${filtered.length} Active`;

  tbody.innerHTML = filtered.map(c => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.node}</td>
      <td><span class="pill ${c.status}">${c.status.toUpperCase()}</span></td>
      <td>${c.cpu}</td>
      <td>${c.ram}</td>
      <td>${c.uptime}</td>
    </tr>
  `).join('');
}

function renderJellyfinSessions() {
  const list = document.getElementById('jfSessionsList');
  document.getElementById('jfNavCount').textContent = jellyfinSessions.length;
  document.getElementById('jfActiveUsers').textContent = jellyfinSessions.length;

  list.innerHTML = jellyfinSessions.map(s => {
    const isTranscoding = s.mode.includes('Transcode');
    const pillClass = isTranscoding ? 'high' : 'running';
    return `
      <div class="session-item">
        <div class="session-user">
          <div class="user-avatar">${s.user.slice(0, 2).toUpperCase()}</div>
          <div>
            <div class="session-title">${s.user} <span style="color:var(--muted); font-weight:400;">&bull; ${s.device}</span></div>
            <div class="session-sub">Playing: <strong>${s.media}</strong></div>
          </div>
        </div>
        <div class="session-meta">
          <span class="pill ${pillClass}">${s.mode}</span>
          <div class="session-sub" style="margin-top:0.22rem;">${s.bitrate} &bull; ${s.progress}</div>
        </div>
      </div>
    `;
  }).join('');
}

function toggleNodeFilter(event, nodeId) {
  if (event.target.closest('.drag-handle')) return;
  selectedNode = selectedNode === nodeId ? null : nodeId;
  document.getElementById('selectedNodeLabel').textContent = selectedNode || 'All Nodes';
  renderNodes();
  renderContainers();
}

// --- 11. Live Telemetry Loop & Fault Evaluation ---
function jitter(base, variance, min = 1, max = 100) {
  return Math.min(max, Math.max(min, Math.round(base + (Math.random() * variance * 2 - variance))));
}

function tickTelemetry() {
  if (!isStreaming) return;

  if (activePreset === 'normal') {
    nodes[0].cpu = jitter(28, 6);  nodes[0].temp = jitter(46, 2); nodes[0].watts = jitter(34, 3);
    nodes[1].cpu = jitter(34, 8);  nodes[1].temp = jitter(49, 2); nodes[1].watts = jitter(38, 4);
    nodes[2].cpu = jitter(18, 4);  nodes[2].temp = jitter(41, 1); nodes[2].watts = jitter(19, 2);
    nodes[3].cpu = jitter(22, 5);  nodes[3].temp = jitter(44, 2); nodes[3].watts = jitter(8, 1);
    containers[0].status = 'running'; containers[0].cpu = '14.2%';
    containers[2].status = 'running';
    document.getElementById('jfTranscodes').textContent = '1 HW';
    document.getElementById('jfBitrate').textContent = '48.4 Mbps';
  } else if (activePreset === 'warning') {
    nodes[0].cpu = jitter(52, 8);  nodes[0].temp = jitter(58, 3); nodes[0].watts = jitter(54, 4);
    nodes[1].cpu = jitter(84, 5);  nodes[1].temp = jitter(74, 3); nodes[1].watts = jitter(78, 5);
    nodes[2].cpu = jitter(45, 7);  nodes[2].temp = jitter(51, 2); nodes[2].watts = jitter(28, 3);
    nodes[3].cpu = jitter(30, 5);  nodes[3].temp = jitter(47, 2); nodes[3].watts = jitter(9, 1);
    containers[0].status = 'high';    containers[0].cpu = '76.4%';
    containers[2].status = 'running';
    document.getElementById('jfTranscodes').textContent = '3 HW';
    document.getElementById('jfBitrate').textContent = '86.2 Mbps';
  } else if (activePreset === 'critical') {
    nodes[0].cpu = jitter(91, 4);  nodes[0].temp = jitter(86, 3); nodes[0].watts = jitter(89, 5);
    nodes[1].cpu = jitter(96, 3);  nodes[1].temp = jitter(91, 2); nodes[1].watts = jitter(95, 4);
    nodes[2].cpu = jitter(78, 6);  nodes[2].temp = jitter(68, 3); nodes[2].watts = jitter(41, 3);
    nodes[3].cpu = jitter(48, 8);  nodes[3].temp = jitter(55, 2); nodes[3].watts = jitter(11, 1);
    containers[0].status = 'high';    containers[0].cpu = '88.1%';
    containers[2].status = 'error';
    document.getElementById('jfTranscodes').textContent = '4 MAX';
    document.getElementById('jfBitrate').textContent = '112.0 Mbps';
  }

  // Evaluate specific faults for Top Alert Banner + 3D Avatar
  const hotNodes = nodes.filter(n => n.temp >= 85 || n.cpu >= 90);
  const warmNodes = nodes.filter(n => n.temp >= 70 || n.cpu >= 75);
  const failedContainers = containers.filter(c => c.status === 'error');

  if (hotNodes.length > 0 || failedContainers.length > 0) {
    const nodeMsg = hotNodes.map(n => `${n.id} (${n.cpu}% CPU, ${n.temp}°C)`).join(', ');
    const contMsg = failedContainers.length ? ` • Container DOWN: ${failedContainers.map(c => c.name).join(', ')}` : '';
    setSystemHealth('critical', 'CRITICAL RACK ALERT', `${nodeMsg}${contMsg}`);
  } else if (warmNodes.length > 0) {
    const warnMsg = warmNodes.map(n => `${n.id} at ${n.cpu}% CPU / ${n.temp}°C (Heavy QSV Transcode)`).join(', ');
    setSystemHealth('warning', 'PERFORMANCE DEGRADED', warnMsg);
  } else {
    setSystemHealth('healthy', 'SYSTEMS NOMINAL', 'All 4 nodes and 8 containers operating within normal thresholds.');
  }

  // Update Charts
  const targetNodes = selectedNode ? nodes.filter(n => n.id === selectedNode) : nodes;
  const avgCpu = Math.round(targetNodes.reduce((s, n) => s + n.cpu, 0) / targetNodes.length);
  const avgRam = Math.round(targetNodes.reduce((s, n) => s + n.ram, 0) / targetNodes.length);
  pushPoint(charts.compute.instance, [avgCpu, avgRam]);

  const netSpeed = activePreset === 'critical' ? jitter(490, 40, 10, 600) : activePreset === 'warning' ? jitter(280, 30, 10, 600) : jitter(65, 20, 5, 600);
  const diskSpeed = activePreset === 'critical' ? jitter(530, 35, 10, 600) : activePreset === 'warning' ? jitter(340, 35, 10, 600) : jitter(95, 25, 5, 600);
  pushPoint(charts.io.instance, [netSpeed, diskSpeed]);

  const jfBw = activePreset === 'critical' ? jitter(108, 8, 5, 120) : activePreset === 'warning' ? jitter(84, 7, 5, 120) : jitter(48, 5, 5, 120);
  const qsvLoad = activePreset === 'critical' ? jitter(94, 4, 1, 100) : activePreset === 'warning' ? jitter(68, 6, 1, 100) : jitter(22, 4, 1, 100);
  pushPoint(charts.jellyfin.instance, [jfBw, qsvLoad]);

  if (activeModalChartKey && modalChartInstance) {
    const srcDatasets = charts[activeModalChartKey].instance.data.datasets;
    srcDatasets.forEach((ds, idx) => {
      modalChartInstance.data.datasets[idx].data = [...ds.data];
    });
    modalChartInstance.update();
  }

  renderNodes();
  renderContainers();
}

function pushPoint(chart, values) {
  values.forEach((val, i) => {
    chart.data.datasets[i].data.shift();
    chart.data.datasets[i].data.push(val);
  });
  chart.update();
}

// --- 12. Boot ---
document.querySelectorAll('.btn[data-preset]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn[data-preset]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activePreset = btn.dataset.preset;
    tickTelemetry();
  });
});

const pauseBtn = document.getElementById('pauseStreamBtn');
pauseBtn.addEventListener('click', () => {
  isStreaming = !isStreaming;
  pauseBtn.textContent = isStreaming ? 'Pause' : 'Resume';
});

renderNodes();
renderContainers();
renderJellyfinSessions();

initSortable('nodesGrid', 'rack_nodes_order');
initSortable('clusterGrid', 'rack_cluster_order');
initSortable('jellyfinGrid', 'rack_jf_order');
initResizableBoxes();

setInterval(tickTelemetry, 1000);