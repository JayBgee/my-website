const AppState = {
    data: [],
    goals: {
        targetRate: 50,
        limitLandfill: 10
    },
    alertSound: new Audio('alert.mp3'),
    charts: {
        pie: null,
        trend: null,
        analyticsBar: null,
        analyticsRadar: null 
    },

    init() {
        this.loadData();
        this.initCharts();
        this.setupNavigation(); 
        this.renderUI();
        this.setupEventListeners();

        document.addEventListener('click', () => {
            this.alertSound.play().then(() => {
                this.alertSound.pause();
                this.alertSound.currentTime = 0;
            }).catch(() => {});
        }, { once: true });
    },

    loadData() {
        const storedData = localStorage.getItem('recycleDataPro');
        const storedGoals = localStorage.getItem('recycleGoals');
        
        if (storedData) this.data = JSON.parse(storedData);
        if (storedGoals) this.goals = JSON.parse(storedGoals);
    },

    saveData() {
        localStorage.setItem('recycleDataPro', JSON.stringify(this.data));
        this.renderUI();
    },

    saveGoals() {
        localStorage.setItem('recycleGoals', JSON.stringify(this.goals));
        alert("Goals updated successfully!");
        this.renderUI();
    },

    addEntry(recycle, compost, landfill) {
        const entry = {
            id: Date.now(),
            date: new Date().toLocaleDateString(),
            timestamp: new Date().getTime(),
            recycle: parseFloat(recycle) || 0,
            compost: parseFloat(compost) || 0,
            landfill: parseFloat(landfill) || 0
        };
        this.data.push(entry);
        this.saveData();
    },

    getTotals() {
        return this.data.reduce((acc, curr) => {
            acc.recycle += curr.recycle;
            acc.compost += curr.compost;
            acc.landfill += curr.landfill;
            return acc;
        }, { recycle: 0, compost: 0, landfill: 0 });
    }
};

AppState.initCharts = function() {
    const ctxPie = document.getElementById('compositionChart').getContext('2d');
    const ctxTrend = document.getElementById('trendChart').getContext('2d');
    const ctxBar = document.getElementById('analyticsBarChart').getContext('2d');
    const radarEl = document.getElementById('analyticsRadarChart');

    this.charts.pie = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: ['Recycle', 'Compost', 'Landfill'],
            datasets: [{ data: [0,0,0], backgroundColor: ['#3b82f6', '#10b981', '#9ca3af'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    this.charts.trend = new Chart(ctxTrend, {
        type: 'line',
        data: { 
            labels: [], 
            datasets: [
                { label: 'Recycle', borderColor: '#3b82f6', tension: 0.3, data: [] },
                { label: 'Compost', borderColor: '#10b981', tension: 0.3, data: [] }
        ]},
        options: { responsive: true, maintainAspectRatio: false }
    });

    this.charts.analyticsBar = new Chart(ctxBar, {
        type: 'bar',
        data: { labels: [], datasets: [
            { label: 'Recycle', backgroundColor: '#3b82f6', data: [] },
            { label: 'Landfill', backgroundColor: '#9ca3af', data: [] }
        ]},
        options: { 
            responsive: true, 
            maintainAspectRatio: false,
            scales: { x: { stacked: true }, y: { stacked: true } }
        }
    });

    if (radarEl) {
        const ctxRadar = radarEl.getContext('2d');
        this.charts.analyticsRadar = new Chart(ctxRadar, {
            type: 'radar',
            data: {
                labels: ['Recycle', 'Compost', 'Landfill'],
                datasets: [{
                    label: 'Waste Distribution',
                    data: [0, 0, 0],
                    fill: true,
                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                    borderColor: '#3b82f6',
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
};

AppState.setupNavigation = function() {
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.app-view');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            navItems.forEach(n => n.classList.remove('active'));
            views.forEach(v => v.classList.add('hidden'));
            views.forEach(v => v.classList.remove('active'));

            item.classList.add('active');

            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            if(targetView) {
                targetView.classList.remove('hidden');
                targetView.classList.add('active');
            }
        });
    });
};

AppState.renderUI = function() {
    const totals = this.getTotals();
    const grandTotal = totals.recycle + totals.compost + totals.landfill;
    
    document.getElementById('kpiRecycle').innerText = totals.recycle.toFixed(1) + ' kg';
    document.getElementById('kpiCompost').innerText = totals.compost.toFixed(1) + ' kg';
    document.getElementById('kpiLandfill').innerText = totals.landfill.toFixed(1) + ' kg';
    
    let rate = 0;
    if (grandTotal > 0) rate = ((totals.recycle + totals.compost) / grandTotal) * 100;
    document.getElementById('kpiRate').innerText = rate.toFixed(1) + '%';

    this.charts.pie.data.datasets[0].data = [totals.recycle, totals.compost, totals.landfill];
    this.charts.pie.update();

    const recent = this.data.slice(-7);
    this.charts.trend.data.labels = recent.map(d => d.date);
    this.charts.trend.data.datasets[0].data = recent.map(d => d.recycle);
    this.charts.trend.data.datasets[1].data = recent.map(d => d.compost);
    this.charts.trend.update();

    const tableBody = document.getElementById('historyTableBody');
    tableBody.innerHTML = '';
    
    [...this.data].reverse().slice(0, 5).forEach(entry => {
        const totalEntry = entry.recycle + entry.compost + entry.landfill;
        const entryRate = totalEntry > 0 ? ((entry.recycle + entry.compost) / totalEntry) * 100 : 0;
        
        let statusHtml = '';

        if (entryRate >= 80) {
            statusHtml = '<span style="color:#10b981;font-weight:bold;">Excellent</span>';
        } else if (entryRate >= 50) {
            statusHtml = '<span style="color:#f59e0b;font-weight:bold;">Good</span>';
        } else {
            statusHtml = '<span style="color:#ef4444;font-weight:bold;">Poor</span>';
        }
        
        tableBody.innerHTML += `<tr>
            <td>${entry.date}</td>
            <td>${entry.recycle}</td>
            <td>${entry.compost}</td>
            <td>${entry.landfill}</td>
            <td><strong>${totalEntry.toFixed(1)}</strong></td>
            <td>${entryRate.toFixed(1)}%</td>
            <td>${statusHtml}</td>
        </tr>`;
    });

    const allEntries = this.data.slice(-10);
    this.charts.analyticsBar.data.labels = allEntries.map(d => d.date);
    this.charts.analyticsBar.data.datasets[0].data = allEntries.map(d => d.recycle);
    this.charts.analyticsBar.data.datasets[1].data = allEntries.map(d => d.landfill);
    this.charts.analyticsBar.update();

    const totalRecycledEl = document.getElementById('analyticsTotalRecycled');
    const wasteReducedEl = document.getElementById('analyticsWasteReduced');
    
    if (totalRecycledEl) {
        totalRecycledEl.innerText = totals.recycle.toFixed(1) + ' kg';
    }
    
    if (wasteReducedEl) {
        const totalReduced = totals.recycle + totals.compost;
        wasteReducedEl.innerText = totalReduced.toFixed(1) + ' kg';
    }

    document.getElementById('goalRateInput').value = this.goals.targetRate;
    document.getElementById('goalLandfillInput').value = this.goals.limitLandfill;

    const rateWidth = Math.min(rate, 100);
    document.getElementById('progRateBar').style.width = rateWidth + '%';
    document.getElementById('progRateText').innerText = rate.toFixed(1) + '%';
    
    const rateBar = document.getElementById('progRateBar');
    if (rate < this.goals.targetRate) rateBar.style.backgroundColor = '#f59e0b';
    else rateBar.style.backgroundColor = '#9333ea';

    const weeklyLandfill = recent.reduce((sum, item) => sum + item.landfill, 0);
    document.getElementById('progLandfillText').innerText = weeklyLandfill.toFixed(1) + ' kg';
    
    let landfillPct = (weeklyLandfill / this.goals.limitLandfill) * 100;
    if (landfillPct > 100) landfillPct = 100;
    
    document.getElementById('progLandfillBar').style.width = landfillPct + '%';
    
    const landBar = document.getElementById('progLandfillBar');
    const videoAlert = document.getElementById('limitWarningVideo');

    if (weeklyLandfill >= this.goals.limitLandfill) {
        landBar.style.backgroundColor = '#ef4444'; 
        if(videoAlert) videoAlert.classList.remove('hidden');
        this.alertSound.play().catch(e => {});
    } else {
        landBar.style.backgroundColor = '#4b5563'; 
        if(videoAlert) videoAlert.classList.add('hidden');
    }
};

AppState.setupEventListeners = function() {
    const logModal = document.getElementById('logModal');
    const openLogBtn = document.getElementById('openLogModal');
    const closeLogBtn = document.getElementById('closeModal');
    const cancelLogBtn = document.getElementById('cancelModal');

    if (openLogBtn) openLogBtn.addEventListener('click', () => logModal.classList.remove('hidden'));
    if (closeLogBtn) closeLogBtn.addEventListener('click', () => logModal.classList.add('hidden'));
    if (cancelLogBtn) cancelLogBtn.addEventListener('click', () => logModal.classList.add('hidden'));

    const infoModal = document.getElementById('infoModal');
    const openInfoBtn = document.getElementById('openInfoModal');
    const closeInfoX = document.getElementById('closeInfoModal');
    const closeInfoBtn = document.getElementById('closeInfoBtn'); 

    if (openInfoBtn) openInfoBtn.addEventListener('click', () => {
        infoModal.classList.remove('hidden');
    });
    if (closeInfoX) closeInfoX.addEventListener('click', () => {
        infoModal.classList.add('hidden');
    });
    if (closeInfoBtn) closeInfoBtn.addEventListener('click', () => {
        infoModal.classList.add('hidden');
    });

    window.addEventListener('click', (e) => {
        if (e.target === logModal) logModal.classList.add('hidden');
        if (e.target === infoModal) infoModal.classList.add('hidden');
    });

    const form = document.getElementById('wasteForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const r = document.getElementById('recycleInput').value;
            const c = document.getElementById('compostInput').value;
            const l = document.getElementById('landfillInput').value;
            this.addEntry(r, c, l);
            form.reset();
            logModal.classList.add('hidden');
        });
    }

    const clearBtn = document.getElementById('clearData');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if(confirm("Clear all history? This cannot be undone.")) { 
                this.data = []; 
                this.saveData(); 
            }
        });
    }

    const goalBtn = document.getElementById('saveGoalsBtn');
    if (goalBtn) {
        goalBtn.addEventListener('click', () => {
            this.goals.targetRate = parseFloat(document.getElementById('goalRateInput').value);
            this.goals.limitLandfill = parseFloat(document.getElementById('goalLandfillInput').value);
            this.saveGoals();
        });
    }

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.toggleAttribute('data-theme');
            const isDark = document.body.hasAttribute('data-theme');
            themeToggle.innerHTML = isDark 
                ? '<i class="fa-solid fa-sun"></i> Light Mode' 
                : '<i class="fa-solid fa-moon"></i> Dark Mode';
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    AppState.init();
});
