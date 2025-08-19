 let transactions = [];
        let savingTarget = 0;

        // Format currency
        function formatCurrency(amount) {
            return new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                minimumFractionDigits: 0
            }).format(amount);
        }

        // Add transaction
        function addTransaction() {
            const amount = parseFloat(document.getElementById('amount').value);
            const description = document.getElementById('description').value;
            const category = document.getElementById('category').value;
            const type = document.getElementById('type').value;
            
            // Validation
            if (!amount || amount <= 0) {
                alert('Masukkan jumlah yang valid!');
                return false;
            }
            
            if (!description.trim()) {
                alert('Masukkan deskripsi transaksi!');
                return false;
            }
            
            if (!category) {
                alert('Pilih kategori transaksi!');
                return false;
            }
            
            if (!type) {
                alert('Pilih jenis transaksi!');
                return false;
            }
            
            const transaction = {
                id: Date.now(),
                amount: amount,
                description: description.trim(),
                category: category,
                type: type,
                date: new Date().toLocaleDateString('id-ID')
            };
            
            transactions.unshift(transaction);
            updateDisplay();
            
            // Reset form
            document.getElementById('transactionForm').reset();
            
            // Add animation
            setTimeout(() => {
                const newItem = document.querySelector('.transaction-item');
                if (newItem) newItem.classList.add('fade-in');
            }, 100);
            
            return false;
        }

        // Form submit handler
        document.getElementById('transactionForm').addEventListener('submit', function(e) {
            e.preventDefault();
            addTransaction();
        });

        // Update display
        function updateDisplay() {
            updateBalance();
            updateTransactionList();
            updateTargetProgress();
        }

        // Update balance
        function updateBalance() {
            const totalIncome = transactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);
            
            const totalExpense = transactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);
            
            const balance = totalIncome - totalExpense;
            
            document.getElementById('totalBalance').textContent = formatCurrency(balance);
            document.getElementById('totalIncome').textContent = formatCurrency(totalIncome);
            document.getElementById('totalExpense').textContent = formatCurrency(totalExpense);
        }

        // Update transaction list
        function updateTransactionList() {
            const listElement = document.getElementById('transactionList');
            
            if (transactions.length === 0) {
                listElement.innerHTML = `
                    <p style="text-align: center; color: #718096; padding: 20px;">
                        Belum ada transaksi. Mulai tambahkan transaksi pertama Anda!
                    </p>
                `;
                return;
            }
            
            listElement.innerHTML = transactions.map(transaction => `
                <div class="transaction-item ${transaction.type}">
                    <div class="transaction-info">
                        <div class="transaction-desc">${transaction.description}</div>
                        <div class="transaction-category">${getCategoryIcon(transaction.category)} ${transaction.category} • ${transaction.date}</div>
                    </div>
                    <div>
                        <span class="transaction-amount ${transaction.type}">
                            ${transaction.type === 'income' ? '+' : '-'}${formatCurrency(transaction.amount)}
                        </span>
                        <button class="delete-btn" onclick="deleteTransaction(${transaction.id})">×</button>
                    </div>
                </div>
            `).join('');
        }

        // Get category icon
        function getCategoryIcon(category) {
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

        // Delete transaction
        function deleteTransaction(id) {
            transactions = transactions.filter(t => t.id !== id);
            updateDisplay();
        }

        // Set saving target
        function setSavingTarget() {
            const target = parseFloat(document.getElementById('savingTarget').value);
            if (target > 0) {
                savingTarget = target;
                updateTargetProgress();
            }
        }

        // Update target progress
        function updateTargetProgress() {
            if (savingTarget <= 0) return;
            
            const currentBalance = transactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0) - 
                transactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);
            
            const progress = Math.min((currentBalance / savingTarget) * 100, 100);
            
            document.getElementById('targetProgress').style.display = 'block';
            document.getElementById('progressBar').style.width = progress + '%';
            document.getElementById('progressText').textContent = 
                `${formatCurrency(currentBalance)} dari ${formatCurrency(savingTarget)} (${progress.toFixed(1)}%)`;
        }

        // Clear all data
        function clearAllData() {
            if (confirm('Apakah Anda yakin ingin menghapus semua data? Tindakan ini tidak dapat dibatalkan.')) {
                transactions = [];
                savingTarget = 0;
                document.getElementById('savingTarget').value = '';
                document.getElementById('targetProgress').style.display = 'none';
                updateDisplay();
            }
        }

        // Export data
        function exportData() {
            const data = {
                transactions: transactions,
                savingTarget: savingTarget,
                exportDate: new Date().toISOString()
            };
            
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `keuangan-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
        }

        // Initialize display
        updateDisplay();