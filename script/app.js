// Main Application Logic
class MoneyTrackerApp {
    constructor() {
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        // Check if user is logged in
        if (!auth.isLoggedIn()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize database with current user
        db.currentUser = auth.getCurrentUser();
        
        // Load and display data
        this.loadData();
        this.setupEventListeners();
        
        // Update display
        this.updateDisplay();
    }

    setupEventListeners() {
        // Form submission
        const form = document.getElementById('transactionForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleAddTransaction(e));
        }

        // Filter change
        const filterSelect = document.getElementById('filterType');
        if (filterSelect) {
            filterSelect.addEventListener('change', (e) => {
                this.currentFilter = e.target.value;
                this.updateTransactionList();
            });
        }
    }

    loadData() {
        // Load saving target
        const target = db.getSavingTarget();
        const targetInput = document.getElementById('savingTarget');
        if (targetInput && target > 0) {
            targetInput.value = target;
            this.updateTargetProgress();
        }
    }

    handleAddTransaction(event) {
        event.preventDefault();
        
        const amount = parseFloat(document.getElementById('amount').value);
        const description = document.getElementById('description').value;
        const category = document.getElementById('category').value;
        const type = document.getElementById('type').value;
        
        // Validation
        if (!amount || amount <= 0) {
            this.showNotification('Masukkan jumlah yang valid!', 'error');
            return false;
        }
        
        if (!description.trim()) {
            this.showNotification('Masukkan deskripsi transaksi!', 'error');
            return false;
        }
        
        if (!category) {
            this.showNotification('Pilih kategori transaksi!', 'error');
            return false;
        }
        
        if (!type) {
            this.showNotification('Pilih jenis transaksi!', 'error');
            return false;
        }
        
        const transaction = {
            amount: amount,
            description: description.trim(),
            category: category,
            type: type,
            date: new Date().toLocaleDateString('id-ID')
        };
        
        // Add to database
        const savedTransaction = db.addTransaction(transaction);
        
        if (savedTransaction) {
            this.updateDisplay();
            this.clearForm();
            this.showNotification(`Transaksi ${type === 'income' ? 'pemasukan' : 'pengeluaran'} berhasil ditambahkan!`, 'success');
            
            // Add animation to new transaction
            setTimeout(() => {
                const newItem = document.querySelector('.transaction-item');
                if (newItem) newItem.classList.add('fade-in');
            }, 100);
        }
        
        return false;
    }

    clearForm() {
        const form = document.getElementById('transactionForm');
        if (form) form.reset();
    }

    updateDisplay() {
        this.updateBalance();
        this.updateTransactionList();
        this.updateTargetProgress();
        this.updateCategoryStats();
    }

    updateBalance() {
        const stats = db.getStatistics();
        
        document.getElementById('totalBalance').textContent = this.formatCurrency(stats.balance);
        document.getElementById('totalIncome').textContent = this.formatCurrency(stats.totalIncome);
        document.getElementById('totalExpense').textContent = this.formatCurrency(stats.totalExpense);
    }

    updateTransactionList() {
        const listElement = document.getElementById('transactionList');
        const transactions = db.getTransactions();
        
        // Apply filter
        const filteredTransactions = transactions.filter(t => {
            return this.currentFilter === 'all' || t.type === this.currentFilter;
        });
        
        if (filteredTransactions.length === 0) {
            listElement.innerHTML = `
                <p style="text-align: center; color: #718096; padding: 20px;">
                    ${this.currentFilter === 'all' ? 'Belum ada transaksi. Mulai tambahkan transaksi pertama Anda!' : 'Tidak ada transaksi dengan filter ini.'}
                </p>
            `;
            return;
        }
        
        listElement.innerHTML = filteredTransactions.map(transaction => `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-info">
                    <div class="transaction-desc">${transaction.description}</div>
                    <div class="transaction-category">${this.getCategoryIcon(transaction.category)} ${transaction.category} • ${transaction.date}</div>
                </div>
                <div>
                    <span class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                    </span>
                    <button class="delete-btn" onclick="app.deleteTransaction(${transaction.id})" title="Hapus transaksi">×</button>
                </div>
            </div>
        `).join('');
    }

    updateCategoryStats() {
        const stats = db.getStatistics();
        const statsElement = document.getElementById('categoryStats');
        
        if (Object.keys(stats.categoryStats).length === 0) {
            statsElement.innerHTML = `
                <p style="text-align: center; color: #718096; padding: 20px;">
                    Tambahkan transaksi untuk melihat statistik
                </p>
            `;
            return;
        }
        
        // Sort categories by amount (highest first)
        const sortedCategories = Object.entries(stats.categoryStats)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5); // Show top 5 categories
        
        statsElement.innerHTML = sortedCategories.map(([category, amount]) => `
            <div class="category-stat-item">
                <span class="category-name">${this.getCategoryIcon(category)} ${category}</span>
                <span class="category-amount">${this.formatCurrency(amount)}</span>
            </div>
        `).join('');
    }

    getCategoryIcon(category) {
        const icons = {
            'makanan': '🍽️',
            'transportasi': '🚗',
            'belanja': '🛍️',
            'hiburan': '🎬',
            'kesehatan': '⚕️',
            'pendidikan': '📚',
            'tagihan': '💸',
            'gaji': '💼',
            'investasi': '📈',
            'lainnya': '📋'
        };
        return icons[category] || '📋';
    }

    deleteTransaction(id) {
        if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
            db.deleteTransaction(id);
            this.updateDisplay();
            this.showNotification('Transaksi berhasil dihapus!', 'success');
        }
    }

    setSavingTarget() {
        const target = parseFloat(document.getElementById('savingTarget').value);
        if (target > 0) {
            db.setSavingTarget(target);
            this.updateTargetProgress();
            this.showNotification('Target tabungan berhasil diset!', 'success');
        } else {
            this.showNotification('Masukkan target yang valid!', 'error');
        }
    }

    updateTargetProgress() {
        const target = db.getSavingTarget();
        if (target <= 0) return;
        
        const stats = db.getStatistics();
        const progress = Math.min((stats.balance / target) * 100, 100);
        
        document.getElementById('targetProgress').style.display = 'block';
        document.getElementById('progressBar').style.width = progress + '%';
        document.getElementById('progressText').textContent = 
            `${this.formatCurrency(stats.balance)} dari ${this.formatCurrency(target)} (${progress.toFixed(1)}%)`;
    }

    exportData() {
        try {
            const data = db.exportData();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `moneytracker-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            
            this.showNotification('Data berhasil diexport!', 'success');
        } catch (error) {
            this.showNotification('Gagal export data: ' + error.message, 'error');
        }
    }

    importData() {
        document.getElementById('importFile').click();
    }

    handleImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                db.importData(data);
                this.updateDisplay();
                this.showNotification('Data berhasil diimport!', 'success');
            } catch (error) {
                this.showNotification('Gagal import data: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
        
        // Reset file input
        event.target.value = '';
    }

    clearAllData() {
        if (confirm('Apakah Anda yakin ingin menghapus semua data? Tindakan ini tidak dapat dibatalkan.')) {
            db.clearAllData();
            document.getElementById('savingTarget').value = '';
            document.getElementById('targetProgress').style.display = 'none';
            this.updateDisplay();
            this.showNotification('Semua data berhasil dihapus!', 'success');
        }
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()" style="background: none; border: none; color: inherit; font-size: 18px; cursor: pointer; margin-left: 10px;">&times;</button>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 1000;
            max-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
            background: ${type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : '#5a67d8'};
        `;

        // Add animation keyframes if not exists
        if (!document.getElementById('notificationStyles')) {
            const style = document.createElement('style');
            style.id = 'notificationStyles';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
}

// Global functions for onclick handlers
function setSavingTarget() {
    app.setSavingTarget();
}

function exportData() {
    app.exportData();
}

function importData() {
    app.importData();
}

function clearAllData() {
    app.clearAllData();
}

function handleImport(event) {
    app.handleImport(event);
}

function filterTransactions() {
    const select = document.getElementById('filterType');
    app.currentFilter = select.value;
    app.updateTransactionList();
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new MoneyTrackerApp();
});