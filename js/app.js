// CryptoTrack - Main Application JavaScript

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    CryptoTrack.init();
});

// Main Application Object
const CryptoTrack = {
    // State
    portfolio: JSON.parse(localStorage.getItem('cryptoPortfolio')) || [],
    watchlist: JSON.parse(localStorage.getItem('cryptoWatchlist')) || ['BTC', 'ETH', 'SOL'],
    alerts: JSON.parse(localStorage.getItem('cryptoAlerts')) || [],
    
    // Current view
    currentView: 'dashboard',
    
    // Chart instance
    chart: null,
    allocationChart: null,
    
    // Crypto data cache
    cryptoData: {},
    
    // Crypto icons mapping
    cryptoIcons: {
        'BTC': '₿',
        'ETH': 'Ξ',
        'SOL': '◎',
        'BNB': 'B',
        'XRP': '✕',
        'ADA': '₳',
        'DOGE': 'Ð',
        'LINK': '⬡',
        'DOT': '●',
        'MATIC': 'MATIC'
    },
    
    // Initialize
    init() {
        this.setupNavigation();
        this.setupEventListeners();
        this.loadInitialData();
        this.startAutoRefresh();
    },
    
    // Navigation
    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const view = item.dataset.view;
                this.switchView(view);
            });
        });
    },
    
    switchView(viewName) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });
        
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(viewName).classList.add('active');
        
        this.currentView = viewName;
        this.loadViewData(viewName);
    },
    
    // Event Listeners
    setupEventListeners() {
        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });
        
        // Refresh
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshAllData();
        });
        
        // Add Asset Modal
        document.getElementById('addAssetBtn').addEventListener('click', () => {
            this.openModal('addAssetModal');
        });
        
        document.getElementById('cancelAddAsset').addEventListener('click', () => {
            this.closeModal('addAssetModal');
        });
        
        document.getElementById('confirmAddAsset').addEventListener('click', () => {
            this.addAssetToPortfolio();
        });
        
        // Create Alert Modal
        document.getElementById('createAlertBtn').addEventListener('click', () => {
            this.openModal('createAlertModal');
        });
        
        document.getElementById('cancelCreateAlert').addEventListener('click', () => {
            this.closeModal('createAlertModal');
        });
        
        document.getElementById('confirmCreateAlert').addEventListener('click', () => {
            this.createAlert();
        });
        
        // Modal close on backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });
        
        // Filter tabs
        document.querySelectorAll('.filter-tabs .tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const parent = tab.parentElement;
                parent.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.handleFilter(tab.dataset.filter);
            });
        });
        
        // Chart range buttons
        document.querySelectorAll('.chart-controls .btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.chart-controls .btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.updateQuickChart(btn.dataset.range);
            });
        });
        
        // Chart symbol change
        document.getElementById('chartSymbol').addEventListener('change', (e) => {
            this.loadQuickChart(e.target.value);
        });
    },
    
    // Load Initial Data
    async loadInitialData() {
        await Promise.all([
            this.loadCryptoData(),
            this.loadMarketMovers(),
            this.loadTrending(),
            this.loadDashboardData()
        ]);
    },
    
    // Load Crypto Data
    async loadCryptoData() {
        // Using CoinGecko API - free tier
        const ids = 'bitcoin,ethereum,solana,binancecoin,ripple,cardano,dogecoin,chainlink,polkadot,polygon';
        
        try {
            const response = await fetch(
                `${API_CONFIG.crypto.base}/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=false&price_change_percentage=24h,7d`
            );
            const data = await response.json();
            
            this.cryptoData = {};
            data.forEach(coin => {
                this.cryptoData[coin.symbol.toUpperCase()] = {
                    id: coin.id,
                    symbol: coin.symbol.toUpperCase(),
                    name: coin.name,
                    price: coin.current_price,
                    change24h: coin.price_change_percentage_24h,
                    change7d: coin.price_change_percentage_7d_in_currency,
                    marketCap: coin.market_cap,
                    volume24h: coin.total_volume,
                    high24h: coin.high_24h,
                    low24h: coin.low_24h,
                    icon: this.cryptoIcons[coin.symbol.toUpperCase()] || '🪙'
                };
            });
            
        } catch (error) {
            console.error('Error loading crypto data:', error);
            // Use demo data if API fails
            this.loadDemoData();
        }
    },
    
    loadDemoData() {
        this.cryptoData = {
            'BTC': { symbol: 'BTC', name: 'Bitcoin', price: 78931.66, change24h: -5.93, marketCap: '1.577T', volume24h: '72.96B', icon: '₿' },
            'ETH': { symbol: 'ETH', name: 'Ethereum', price: 2449.42, change24h: -9.04, marketCap: '295.63B', volume24h: '49.82B', icon: 'Ξ' },
            'SOL': { symbol: 'SOL', name: 'Solana', price: 105.28, change24h: -11.04, marketCap: '59.62B', volume24h: '9.63B', icon: '◎' },
            'BNB': { symbol: 'BNB', name: 'BNB', price: 782.22, change24h: -8.07, marketCap: '106.66B', volume24h: '3.35B', icon: 'B' },
            'XRP': { symbol: 'XRP', name: 'XRP', price: 1.67, change24h: -4.17, marketCap: '101.36B', volume24h: '6.64B', icon: '✕' },
            'ADA': { symbol: 'ADA', name: 'Cardano', price: 0.30, change24h: -6.05, marketCap: '10.70B', volume24h: '1.43B', icon: '₳' },
            'DOGE': { symbol: 'DOGE', name: 'Dogecoin', price: 0.11, change24h: -8.40, marketCap: '17.73B', volume24h: '2.77B', icon: 'Ð' },
            'LINK': { symbol: 'LINK', name: 'Chainlink', price: 10.04, change24h: -6.53, marketCap: '7.11B', volume24h: '1.33B', icon: '⬡' }
        };
    },
    
    // Load Dashboard
    async loadDashboardData() {
        this.updatePortfolioSummary();
        this.loadQuickChart('BTC');
    },
    
    // Load Market Movers
    loadMarketMovers() {
        const cryptos = Object.values(this.cryptoData);
        
        const sorted = [...cryptos].sort((a, b) => b.change24h - a.change24h);
        const gainers = sorted.slice(0, 5);
        const losers = sorted.slice(-5).reverse();
        
        this.moversData = { gainers, losers };
        this.renderMovers('gainers');
    },
    
    renderMovers(type) {
        const data = this.moversData[type];
        const container = document.getElementById('moversList');
        
        container.innerHTML = data.map(coin => `
            <div class="watchlist-item" onclick="CryptoTrack.loadQuickChart('${coin.symbol}')">
                <div class="item-info">
                    <span style="font-size: 24px; margin-right: 8px;">${coin.icon}</span>
                    <div>
                        <span class="item-symbol">${coin.symbol}</span>
                        <span class="item-name">${coin.name}</span>
                    </div>
                </div>
                <div class="item-price">
                    <div>$${coin.price.toLocaleString()}</div>
                    <div class="item-change ${coin.change24h >= 0 ? 'positive' : 'negative'}">
                        ${coin.change24h >= 0 ? '+' : ''}${coin.change24h.toFixed(2)}%
                    </div>
                </div>
            </div>
        `).join('');
        
        // Update tab click handlers
        document.querySelectorAll('.movers-tabs .tab').forEach(tab => {
            tab.onclick = () => {
                document.querySelectorAll('.movers-tabs .tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.renderMovers(tab.dataset.movers);
            };
        });
    },
    
    // Load Trending
    loadTrending() {
        const trending = [
            { symbol: 'HYPE', name: 'Hyperliquid', change: 36.68, icon: '⚡' },
            { symbol: 'CANT', name: 'Canton', change: 52.36, icon: '🏛️' },
            { symbol: 'WIF', name: 'dogwifhat', change: -15.23, icon: '🎩' },
            { symbol: 'PEPE', name: 'Pepe', change: -22.45, icon: '🐸' },
            { symbol: 'BONK', name: 'Bonk', change: 18.92, icon: '🐕' }
        ];
        
        const container = document.getElementById('trendingList');
        container.innerHTML = trending.map(coin => `
            <div class="trending-item" onclick="CryptoTrack.loadQuickChart('${coin.symbol}')">
                <div class="item-info">
                    <span style="font-size: 24px; margin-right: 8px;">${coin.icon}</span>
                    <div>
                        <span class="item-symbol">${coin.symbol}</span>
                        <span class="item-name">${coin.name}</span>
                    </div>
                </div>
                <div class="item-change ${coin.change >= 0 ? 'positive' : 'negative'}">
                    ${coin.change >= 0 ? '+' : ''}${coin.change}%
                </div>
            </div>
        `).join('');
    },
    
    // Load Quick Chart
    async loadQuickChart(symbol) {
        const canvas = document.getElementById('quickChart');
        if (!canvas || !window.Chart) return;
        
        const ctx = canvas.getContext('2d');
        
        // Destroy existing chart
        if (this.chart) {
            this.chart.destroy();
        }
        
        // Generate demo data for the chart
        const points = { '1D': 24, '7D': 7, '30D': 30, '1Y': 365 }[document.querySelector('.chart-controls .btn.active').dataset.range] || 7;
        const labels = this.generateDateLabels(points);
        const basePrice = this.cryptoData[symbol]?.price || 50000;
        const data = this.generatePriceData(points, basePrice);
        
        const color = this.cryptoData[symbol]?.change24h >= 0 ? '#10b981' : '#ef4444';
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: symbol,
                    data: data,
                    borderColor: color,
                    backgroundColor: `${color}20`,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#64748b' }
                    },
                    y: {
                        grid: { color: '#334155' },
                        ticks: {
                            color: '#64748b',
                            callback: (value) => '$' + this.formatNumber(value)
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
        
        // Update chart symbol dropdown
        document.getElementById('chartSymbol').value = symbol;
    },
    
    updateQuickChart(range) {
        const symbol = document.getElementById('chartSymbol').value;
        this.loadQuickChart(symbol);
    },
    
    // Load Markets View
    loadMarketsView() {
        const cryptos = Object.values(this.cryptoData);
        this.renderCryptoGrid(cryptos);
    },
    
    renderCryptoGrid(cryptos) {
        const grid = document.getElementById('cryptoGrid');
        grid.innerHTML = cryptos.map(coin => `
            <div class="asset-card" onclick="CryptoTrack.showAssetDetail('${coin.symbol}')">
                <div class="asset-header">
                    <div style="display: flex; align-items: center;">
                        <span style="font-size: 32px; margin-right: 12px;">${coin.icon}</span>
                        <div class="asset-info">
                            <div class="asset-symbol">${coin.symbol}</div>
                            <div class="asset-name">${coin.name}</div>
                        </div>
                    </div>
                    <div class="asset-price">
                        <div class="price">$${coin.price.toLocaleString()}</div>
                        <div class="change ${coin.change24h >= 0 ? 'positive' : 'negative'}">
                            ${coin.change24h >= 0 ? '+' : ''}${coin.change24h.toFixed(2)}%
                        </div>
                    </div>
                </div>
                <div class="asset-stats">
                    <div class="asset-stat">
                        <span class="asset-stat-label">市值</span>
                        <span class="asset-stat-value">${this.formatMarketCap(coin.marketCap)}</span>
                    </div>
                    <div class="asset-stat">
                        <span class="asset-stat-label">24h交易量</span>
                        <span class="asset-stat-value">${this.formatNumber(coin.volume24h)}</span>
                    </div>
                    <div class="asset-stat">
                        <span class="asset-stat-label">7天变化</span>
                        <span class="asset-stat-value ${coin.change7d >= 0 ? 'positive' : 'negative'}">
                            ${coin.change7d >= 0 ? '+' : ''}${coin.change7d?.toFixed(2) || 0}%
                        </span>
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    // Load Portfolio
    loadPortfolio() {
        this.updatePortfolioSummary();
        this.renderPortfolioTable();
        this.renderAllocationChart();
    },
    
    updatePortfolioSummary() {
        let totalValue = 0;
        let totalCost = 0;
        
        for (const position of this.portfolio) {
            const currentPrice = this.cryptoData[position.symbol]?.price || position.avgPrice;
            const value = position.quantity * currentPrice;
            const cost = position.quantity * position.avgPrice;
            
            totalValue += value;
            totalCost += cost;
        }
        
        const dailyChange = totalValue * (Math.random() * 0.05 - 0.02); // Demo
        const totalReturn = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;
        
        document.getElementById('totalValue').textContent = this.formatCurrency(totalValue);
        document.getElementById('dailyChange').textContent = 
            `${dailyChange >= 0 ? '+' : ''}${this.formatCurrency(dailyChange)}`;
        document.getElementById('dailyChange').className = 
            `stat-value ${dailyChange >= 0 ? 'positive' : 'negative'}`;
        document.getElementById('totalReturn').textContent = 
            `${totalReturn >= 0 ? '+' : ''}${totalReturn.toFixed(2)}%`;
        document.getElementById('totalReturn').className = 
            `stat-value ${totalReturn >= 0 ? 'positive' : 'negative'}`;
    },
    
    renderPortfolioTable() {
        const tbody = document.getElementById('portfolioTable');
        
        if (this.portfolio.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        暂无持仓，点击"添加持仓"开始
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = this.portfolio.map((position, index) => {
            const currentPrice = this.cryptoData[position.symbol]?.price || position.avgPrice;
            const value = position.quantity * currentPrice;
            const profit = (currentPrice - position.avgPrice) * position.quantity;
            const percent = ((currentPrice - position.avgPrice) / position.avgPrice) * 100;
            
            return `
                <tr>
                    <td>
                        <strong>${position.symbol}</strong>
                    </td>
                    <td>${position.quantity.toFixed(6)}</td>
                    <td>${this.formatCurrency(position.avgPrice)}</td>
                    <td>${this.formatCurrency(currentPrice)}</td>
                    <td class="${profit >= 0 ? 'positive' : 'negative'}">
                        ${profit >= 0 ? '+' : ''}${this.formatCurrency(profit)} (${percent.toFixed(2)}%)
                    </td>
                    <td>
                        <button class="btn btn-small btn-danger" onclick="CryptoTrack.removePosition(${index})">删除</button>
                    </td>
                </tr>
            `;
        }).join('');
    },
    
    renderAllocationChart() {
        const canvas = document.getElementById('allocationChart');
        if (!canvas || !window.Chart) return;
        
        const ctx = canvas.getContext('2d');
        
        if (this.allocationChart) {
            this.allocationChart.destroy();
        }
        
        if (this.portfolio.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('暂无投资组合数据', canvas.width / 2, canvas.height / 2);
            return;
        }
        
        const labels = this.portfolio.map(p => p.symbol);
        const data = this.portfolio.map(p => p.quantity * (this.cryptoData[p.symbol]?.price || p.avgPrice));
        
        this.allocationChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#f59e0b', '#10b981', '#ef4444', '#8b5cf6',
                        '#ec4899', '#06b6d4', '#84cc16', '#f97316'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#94a3b8', padding: 16 }
                    }
                }
            }
        });
    },
    
    // Load News
    loadNews() {
        const news = [
            {
                title: '比特币跌破80,000美元，加密市场继续回调',
                source: 'CryptoTimes',
                time: '2小时前',
                image: 'https://picsum.photos/seed/btc/400/200'
            },
            {
                title: '以太坊Gas费用创历史新低，DeFi活动增加',
                source: 'CoinDesk',
                time: '4小时前',
                image: 'https://picsum.photos/seed/eth/400/200'
            },
            {
                title: 'Solana生态项目爆发，TVL创月度新高',
                source: 'The Block',
                time: '6小时前',
                image: 'https://picsum.photos/seed/sol/400/200'
            },
            {
                title: '机构投资者持续增持比特币现货ETF',
                source: 'Bloomberg',
                time: '8小时前',
                image: 'https://picsum.photos/seed/etf/400/200'
            }
        ];
        
        this.renderNews(news);
    },
    
    renderNews(news) {
        const grid = document.getElementById('newsGrid');
        grid.innerHTML = news.map(item => `
            <div class="news-card" onclick="window.open('https://news.google.com/search?q=${encodeURIComponent(item.title)}', '_blank')">
                <img src="${item.image}" alt="${item.title}" class="news-image" onerror="this.src='https://picsum.photos/seed/default/400/200'">
                <div class="news-content">
                    <div class="news-source">${item.source}</div>
                    <h4 class="news-title">${item.title}</h4>
                    <div class="news-time">${item.time}</div>
                </div>
            </div>
        `).join('');
    },
    
    // Load Alerts
    loadAlerts() {
        const container = document.getElementById('alertsList');
        
        if (this.alerts.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 60px; color: var(--text-muted);">
                    <p>暂无价格提醒</p>
                    <button class="btn btn-primary" style="margin-top: 16px;" onclick="document.getElementById('createAlertBtn').click()">
                        创建提醒
                    </button>
                </div>
            `;
            return;
        }
        
        container.innerHTML = this.alerts.map((alert, index) => `
            <div class="alert-item">
                <div class="alert-info">
                    <div class="alert-icon ${alert.condition === 'above' ? 'price-above' : 'price-below'}">
                        ${alert.condition === 'above' ? '📈' : '📉'}
                    </div>
                    <div class="alert-details">
                        <h4>${alert.symbol} ${alert.condition === 'above' ? '高于' : '低于'} ${this.formatCurrency(alert.price)}</h4>
                        <p>当前价: ${this.formatCurrency(alert.currentPrice)}</p>
                    </div>
                </div>
                <button class="btn btn-small btn-danger" onclick="CryptoTrack.removeAlert(${index})">删除</button>
            </div>
        `).join('');
    },
    
    // Load View Data
    loadViewData(viewName) {
        switch(viewName) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'markets':
                this.loadMarketsView();
                break;
            case 'portfolio':
                this.loadPortfolio();
                break;
            case 'alerts':
                this.loadAlerts();
                break;
            case 'news':
                this.loadNews();
                break;
        }
    },
    
    // Search
    async handleSearch(query) {
        const results = document.getElementById('searchResults');
        
        if (query.length < 1) {
            results.classList.remove('active');
            return;
        }
        
        const cryptoSymbols = Object.keys(this.cryptoData);
        const filtered = cryptoSymbols.filter(symbol => 
            symbol.toLowerCase().includes(query.toUpperCase()) ||
            this.cryptoData[symbol]?.name.toLowerCase().includes(query.toLowerCase())
        );
        
        if (filtered.length === 0) {
            results.classList.remove('active');
            return;
        }
        
        results.innerHTML = filtered.slice(0, 5).map(symbol => {
            const coin = this.cryptoData[symbol];
            return `
                <div class="search-result-item" onclick="CryptoTrack.selectSearchResult('${symbol}')">
                    <span style="font-size: 24px;">${coin.icon}</span>
                    <div>
                        <strong>${symbol}</strong>
                        <br><small style="color: var(--text-secondary)">${coin.name}</small>
                    </div>
                </div>
            `;
        }).join('');
        
        results.classList.add('active');
    },
    
    selectSearchResult(symbol) {
        document.getElementById('searchInput').value = symbol;
        document.getElementById('searchResults').classList.remove('active');
        this.loadQuickChart(symbol);
        this.switchView('dashboard');
    },
    
    showAssetDetail(symbol) {
        this.loadQuickChart(symbol);
        this.switchView('dashboard');
        this.showToast(`${symbol} 已添加到图表`, 'success');
    },
    
    // Add to Portfolio
    addAssetToPortfolio() {
        const symbol = document.getElementById('assetSymbol').value;
        const quantity = parseFloat(document.getElementById('assetQuantity').value);
        const avgPrice = parseFloat(document.getElementById('assetPrice').value);
        
        if (!quantity || !avgPrice) {
            this.showToast('请填写所有字段', 'error');
            return;
        }
        
        this.portfolio.push({
            symbol,
            quantity,
            avgPrice
        });
        
        localStorage.setItem('cryptoPortfolio', JSON.stringify(this.portfolio));
        this.closeModal('addAssetModal');
        this.loadPortfolio();
        this.showToast(`${symbol} 持仓已添加`, 'success');
        
        document.getElementById('assetQuantity').value = '';
        document.getElementById('assetPrice').value = '';
    },
    
    removePosition(index) {
        const position = this.portfolio[index];
        this.portfolio.splice(index, 1);
        localStorage.setItem('cryptoPortfolio', JSON.stringify(this.portfolio));
        this.loadPortfolio();
        this.showToast(`${position.symbol} 持仓已删除`, 'info');
    },
    
    // Create Alert
    createAlert() {
        const symbol = document.getElementById('alertSymbol').value;
        const condition = document.getElementById('alertCondition').value;
        const price = parseFloat(document.getElementById('alertPrice').value);
        
        if (!price) {
            this.showToast('请填写目标价格', 'error');
            return;
        }
        
        this.alerts.push({
            symbol,
            condition,
            price,
            currentPrice: this.cryptoData[symbol]?.price || 0
        });
        
        localStorage.setItem('cryptoAlerts', JSON.stringify(this.alerts));
        this.closeModal('createAlertModal');
        this.loadAlerts();
        this.showToast(`${symbol} 价格提醒已创建`, 'success');
        
        document.getElementById('alertPrice').value = '';
    },
    
    removeAlert(index) {
        this.alerts.splice(index, 1);
        localStorage.setItem('cryptoAlerts', JSON.stringify(this.alerts));
        this.loadAlerts();
    },
    
    // Refresh
    refreshAllData() {
        this.showToast('正在刷新数据...', 'info');
        this.loadInitialData();
        setTimeout(() => {
            this.showToast('数据已刷新', 'success');
        }, 1500);
    },
    
    // Filter
    handleFilter(filter) {
        let cryptos = Object.values(this.cryptoData);
        
        if (filter === 'major') {
            cryptos = cryptos.slice(0, 8);
        } else if (filter === 'defi') {
            cryptos = cryptos.filter(c => ['LINK', 'UNI', 'AAVE', 'MKR'].includes(c.symbol));
        } else if (filter === 'meme') {
            cryptos = cryptos.filter(c => ['DOGE', 'SHIB', 'PEPE', 'WIF'].includes(c.symbol));
        }
        
        this.renderCryptoGrid(cryptos);
    },
    
    // Auto Refresh - Real-time updates every 60 seconds
    startAutoRefresh() {
        setInterval(() => {
            if (this.currentView === 'dashboard' || this.currentView === 'markets') {
                this.loadCryptoData();
                this.loadMarketMovers();
            }
        }, 60000);
    },
    
    // Utility Functions
    formatCurrency(value) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(value);
    },
    
    formatNumber(value) {
        if (value >= 1e9) return (value / 1e9).toFixed(1) + 'B';
        if (value >= 1e6) return (value / 1e6).toFixed(1) + 'M';
        if (value >= 1e3) return (value / 1e3).toFixed(1) + 'K';
        return value.toString();
    },
    
    formatMarketCap(value) {
        if (value >= 1e12) return '$' + (value / 1e12).toFixed(2) + 'T';
        if (value >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B';
        if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
        return '$' + value;
    },
    
    generateDateLabels(count) {
        const labels = [];
        const now = new Date();
        
        for (let i = count - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setHours(date.getHours() - i);
            labels.push(date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit' }));
        }
        
        return labels;
    },
    
    generatePriceData(count, basePrice) {
        const data = [];
        let price = basePrice;
        
        for (let i = 0; i < count; i++) {
            price = price * (1 + (Math.random() - 0.5) * 0.03);
            data.push(price);
        }
        
        return data;
    },
    
    // Modal
    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    },
    
    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    },
    
    // Toast
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// API Configuration
const API_CONFIG = {
    crypto: {
        base: 'https://api.coingecko.com/api/v3'
    }
};

// Export for global access
window.CryptoTrack = CryptoTrack;
