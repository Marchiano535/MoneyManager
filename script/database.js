// Database Management System
class FinanceDatabase {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Get current user from auth
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
        }
    }

    // Get user-specific storage key
    getUserKey(key) {
        if (!this.currentUser) return null;
        return `user_${this.currentUser.id}_${key}`;
    }

    // Get transactions for current user
    getTransactions() {
        const key = this.getUserKey('transactions');
        if (!key) return [];
        
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    }

    // Save transactions for current user
    saveTransactions(transactions) {
        const key = this.getUserKey('transactions');
        if (!key) return false;
        
        localStorage.setItem(key, JSON.stringify(transactions));
        return true;
    }

    // Add new transaction
    addTransaction(transaction) {
        const transactions = this.getTransactions();
        transaction.id = Date.now();
        transaction.userId = this.currentUser.id;
        transaction.createdAt = new Date().toISOString();
        
        transactions.unshift(transaction);
        this.saveTransactions(transactions);
        return transaction;
    }

    // Update transaction
    updateTransaction(id, updatedData) {
        const transactions = this.getTransactions();
        const index = transactions.findIndex(t => t.id === id);
        
        if (index !== -1) {
            transactions[index] = { ...transactions[index], ...updatedData };
            this.saveTransactions(transactions);
            return transactions[index];
        }
        return null;
    }

    // Delete transaction
    deleteTransaction(id) {
        const transactions = this.getTransactions();
        const filteredTransactions = transactions.filter(t => t.id !== id);
        this.saveTransactions(filteredTransactions);
        return true;
    }

    // Get user settings
    getUserSettings() {
        const key = this.getUserKey('settings');
        if (!key) return {};
        
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : {};
    }

    // Save user settings
    saveUserSettings(settings) {
        const key = this.getUserKey('settings');
        if (!key) return false;
        
        localStorage.setItem(key, JSON.stringify(settings));
        return true;
    }

    // Get saving target
    getSavingTarget() {
        const settings = this.getUserSettings();
        return settings.savingTarget || 0;
    }

    // Set saving target
    setSavingTarget(target) {
        const settings = this.getUserSettings();
        settings.savingTarget = target;
        this.saveUserSettings(settings);
    }

    // Calculate statistics
    getStatistics() {
        const transactions = this.getTransactions();
        
        const totalIncome = transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const totalExpense = transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const balance = totalIncome - totalExpense;
        
        // Category breakdown for expenses
        const categoryStats = {};
        transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                if (categoryStats[t.category]) {
                    categoryStats[t.category] += t.amount;
                } else {
                    categoryStats[t.category] = t.amount;
                }
            });

        return {
            totalIncome,
            totalExpense,
            balance,
            categoryStats,
            transactionCount: transactions.length
        };
    }

    // Export user data
    exportData() {
        const transactions = this.getTransactions();
        const settings = this.getUserSettings();
        
        const exportData = {
            user: {
                id: this.currentUser.id,
                username: this.currentUser.username,
                email: this.currentUser.email
            },
            transactions,
            settings,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        return exportData;
    }

    // Import user data
    importData(data) {
        try {
            if (!data.transactions || !Array.isArray(data.transactions)) {
                throw new Error('Format data tidak valid');
            }

            // Validate data structure
            const requiredFields = ['amount', 'description', 'category', 'type'];
            const isValid = data.transactions.every(t => 
                requiredFields.every(field => t.hasOwnProperty(field))
            );

            if (!isValid) {
                throw new Error('Data transaksi tidak lengkap');
            }

            // Import transactions
            const transactions = data.transactions.map(t => ({
                ...t,
                id: Date.now() + Math.random(), // Ensure unique IDs
                userId: this.currentUser.id,
                importedAt: new Date().toISOString()
            }));

            this.saveTransactions(transactions);

            // Import settings if available
            if (data.settings) {
                this.saveUserSettings(data.settings);
            }

            return true;
        } catch (error) {
            throw new Error('Gagal mengimpor data: ' + error.message);
        }
    }

    // Clear all user data
    clearAllData() {
        const keys = [
            this.getUserKey('transactions'),
            this.getUserKey('settings')
        ];

        keys.forEach(key => {
            if (key) localStorage.removeItem(key);
        });

        return true;
    }

    // Search transactions
    searchTransactions(query, filters = {}) {
        const transactions = this.getTransactions();
        
        return transactions.filter(transaction => {
            // Text search
            const matchesQuery = !query || 
                transaction.description.toLowerCase().includes(query.toLowerCase()) ||
                transaction.category.toLowerCase().includes(query.toLowerCase());

            // Type filter
            const matchesType = !filters.type || 
                filters.type === 'all' || 
                transaction.type === filters.type;

            // Category filter
            const matchesCategory = !filters.category || 
                transaction.category === filters.category;

            // Date range filter
            const matchesDateRange = !filters.dateFrom || !filters.dateTo ||
                (new Date(transaction.date) >= new Date(filters.dateFrom) &&
                 new Date(transaction.date) <= new Date(filters.dateTo));

            return matchesQuery && matchesType && matchesCategory && matchesDateRange;
        });
    }

    // Get monthly summary
    getMonthlySummary(year, month) {
        const transactions = this.getTransactions();
        const monthTransactions = transactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate.getFullYear() === year && 
                   transactionDate.getMonth() === month;
        });

        const income = monthTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const expense = monthTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        return {
            income,
            expense,
            balance: income - expense,
            transactionCount: monthTransactions.length,
            transactions: monthTransactions
        };
    }
}

// Initialize database
const db = new FinanceDatabase();