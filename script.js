// script.js - Menghubungkan frontend dengan API

// ==================== KONFIGURASI ====================
const API_BASE_URL = '/api'; // Untuk production di Vercel
// const API_BASE_URL = 'http://localhost:3000/api'; // Untuk development lokal

// ==================== STATE / DATA ====================
let selectedMethod = null;
let paymentMethods = [];

// ==================== INISIALISASI ====================
document.addEventListener('DOMContentLoaded', function() {
    console.log('Halaman siap!');
    loadPaymentMethods();
    setupEventListeners();
});

// ==================== SETUP EVENT LISTENERS ====================
function setupEventListeners() {
    // Event listener untuk tombol salin
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('copy-btn') || e.target.closest('.copy-btn')) {
            const button = e.target.closest('.copy-btn');
            const phoneNumber = button.getAttribute('data-phone');
            copyToClipboard(phoneNumber);
        }
    });

    // Event listener untuk metode pembayaran
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('payment-option') || e.target.closest('.payment-option')) {
            const option = e.target.closest('.payment-option');
            const methodId = option.getAttribute('data-id');
            selectPaymentMethod(methodId);
        }
    });

    // Event listener untuk form pembayaran
    const paymentForm = document.getElementById('payment-form');
    if (paymentForm) {
        paymentForm.addEventListener('submit', function(e) {
            e.preventDefault();
            processPayment();
        });
    }

    // Event listener untuk tombol close notifikasi
    const closeBtn = document.querySelector('.notification-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', hideNotification);
    }
}

// ==================== API CALLS ====================

/**
 * Memuat daftar metode pembayaran dari API
 */
async function loadPaymentMethods() {
    showLoading('Memuat metode pembayaran...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/payment`);
        const result = await response.json();
        
        if (result.success) {
            paymentMethods = result.data;
            displayPaymentMethods(paymentMethods);
            hideLoading();
        } else {
            showError(result.message || 'Gagal memuat data');
        }
    } catch (error) {
        console.error('Error loading payment methods:', error);
        showError('Gagal terhubung ke server');
    }
}

/**
 * Memproses pembayaran
 */
async function processPayment() {
    if (!selectedMethod) {
        showNotification('Pilih metode pembayaran terlebih dahulu!', 'error');
        return;
    }

    const amount = document.getElementById('amount')?.value;
    if (!amount || amount <= 0) {
        showNotification('Masukkan jumlah pembayaran yang valid!', 'error');
        return;
    }

    const customerName = document.getElementById('customer-name')?.value || 'Anonymous';
    
    showLoading('Memproses pembayaran...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                method: selectedMethod,
                amount: parseInt(amount),
                customerName: customerName
            })
        });
        
        const result = await response.json();
        hideLoading();
        
        if (result.success) {
            showNotification(`✅ Pembayaran berhasil diproses!\nID Transaksi: ${result.data.transactionId}`, 'success');
            // Reset form setelah sukses
            resetPaymentForm();
            // Tampilkan detail transaksi
            showTransactionDetails(result.data);
        } else {
            showNotification(`❌ ${result.message}`, 'error');
        }
    } catch (error) {
        console.error('Error processing payment:', error);
        hideLoading();
        showNotification('❌ Gagal memproses pembayaran', 'error');
    }
}

/**
 * Mengambil detail transaksi berdasarkan ID
 */
async function loadTransactionDetails(transactionId) {
    try {
        const response = await fetch(`${API_BASE_URL}/transaction/${transactionId}`);
        const result = await response.json();
        
        if (result.success) {
            displayTransactionDetails(result.data);
        }
    } catch (error) {
        console.error('Error loading transaction:', error);
    }
}

// ==================== FUNGSI TAMPILAN ====================

/**
 * Menampilkan metode pembayaran di halaman
 */
function displayPaymentMethods(methods) {
    const container = document.getElementById('payment-methods-container');
    if (!container) return;

    if (!methods || methods.length === 0) {
        container.innerHTML = '<p class="no-data">Tidak ada metode pembayaran tersedia</p>';
        return;
    }

    let html = '';
    methods.forEach(method => {
        html += `
            <div class="payment-method ${method.type === 'qris' ? 'qris-method' : ''}" 
                 data-id="${method.id}">
                <div class="method-header">
                    <h3>${method.name}</h3>
                    ${method.logo ? `<img src="${method.logo}" alt="${method.name}" class="method-logo">` : ''}
                </div>
                
                ${method.phone ? `
                    <div class="phone-number-container">
                        <p class="phone-number">${method.phone}</p>
                        <button class="copy-btn" data-phone="${method.phone.replace(/-/g, '')}">
                            📋 Salin
                        </button>
                    </div>
                ` : ''}
                
                ${method.description ? `
                    <p class="method-description">${method.description}</p>
                ` : ''}
                
                ${method.type === 'qris' ? `
                    <div class="qris-container">
                        <img src="/images/qris-example.png" alt="QRIS" class="qris-image">
                        <p class="qris-note">Scan dengan aplikasi e-wallet</p>
                    </div>
                ` : ''}
                
                <button class="select-method-btn" data-id="${method.id}">
                    Pilih Metode Ini
                </button>
            </div>
        `;
    });

    container.innerHTML = html;
}

/**
 * Menampilkan detail transaksi
 */
function displayTransactionDetails(transaction) {
    const container = document.getElementById('transaction-details');
    if (!container) return;

    const statusClass = transaction.status === 'success' ? 'status-success' : 
                       transaction.status === 'pending' ? 'status-pending' : 'status-failed';

    container.innerHTML = `
        <div class="transaction-card">
            <h4>Detail Transaksi</h4>
            <div class="transaction-row">
                <span>ID Transaksi:</span>
                <strong>${transaction.id}</strong>
            </div>
            <div class="transaction-row">
                <span>Metode:</span>
                <span>${transaction.method}</span>
            </div>
            <div class="transaction-row">
                <span>Jumlah:</span>
                <span>Rp ${formatRupiah(transaction.amount)}</span>
            </div>
            <div class="transaction-row">
                <span>Status:</span>
                <span class="status-badge ${statusClass}">${transaction.status}</span>
            </div>
            <div class="transaction-row">
                <span>Tanggal:</span>
                <span>${formatDate(transaction.date)}</span>
            </div>
        </div>
    `;
}

/**
 * Menampilkan loading
 */
function showLoading(message = 'Loading...') {
    const loadingEl = document.getElementById('loading') || createLoadingElement();
    loadingEl.innerHTML = `
        <div class="loading-spinner"></div>
        <p>${message}</p>
    `;
    loadingEl.classList.remove('hidden');
}

/**
 * Menyembunyikan loading
 */
function hideLoading() {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.add('hidden');
    }
}

/**
 * Menampilkan notifikasi
 */
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    if (!notification) return;

    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    
    notification.innerHTML = `
        <div class="notification-content ${type}">
            <span class="notification-icon">${icon}</span>
            <span class="notification-message">${message}</span>
            <button class="notification-close">✕</button>
        </div>
    `;
    
    notification.classList.remove('hidden');
    
    // Auto hide setelah 3 detik untuk success
    if (type === 'success') {
        setTimeout(hideNotification, 3000);
    }
}

/**
 * Menyembunyikan notifikasi
 */
function hideNotification() {
    const notification = document.getElementById('notification');
    if (notification) {
        notification.classList.add('hidden');
    }
}

/**
 * Menampilkan error
 */
function showError(message) {
    console.error(message);
    showNotification(message, 'error');
    hideLoading();
}

// ==================== FUNGSI UTILITY ====================

/**
 * Copy text ke clipboard
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showNotification('✅ Nomor berhasil disalin!', 'success');
    } catch (err) {
        // Fallback untuk browser lama
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showNotification('✅ Nomor berhasil disalin!', 'success');
        } catch (e) {
            showNotification('❌ Gagal menyalin nomor', 'error');
        }
        document.body.removeChild(textarea);
    }
}

/**
 * Memilih metode pembayaran
 */
function selectPaymentMethod(methodId) {
    selectedMethod = methodId;
    
    // Highlight metode yang dipilih
    document.querySelectorAll('.payment-method').forEach(el => {
        el.classList.remove('selected');
    });
    
    const selectedEl = document.querySelector(`[data-id="${methodId}"]`);
    if (selectedEl) {
        selectedEl.classList.add('selected');
    }
    
    showNotification(`Metode pembayaran dipilih`, 'info');
}

/**
 * Reset form pembayaran
 */
function resetPaymentForm() {
    document.getElementById('amount').value = '';
    document.getElementById('customer-name').value = '';
    selectedMethod = null;
    
    document.querySelectorAll('.payment-method').forEach(el => {
        el.classList.remove('selected');
    });
}

/**
 * Menampilkan detail transaksi setelah sukses
 */
function showTransactionDetails(transactionData) {
    const detailsContainer = document.getElementById('recent-transaction');
    if (!detailsContainer) return;

    detailsContainer.innerHTML = `
        <div class="recent-transaction-card">
            <h4>Transaksi Terbaru</h4>
            <p><strong>ID:</strong> ${transactionData.transactionId}</p>
            <p><strong>Metode:</strong> ${transactionData.method}</p>
            <p><strong>Jumlah:</strong> Rp ${formatRupiah(transactionData.amount)}</p>
            <p><strong>Status:</strong> <span class="status-pending">${transactionData.status}</span></p>
            <p><strong>Waktu:</strong> ${new Date(transactionData.timestamp).toLocaleString('id-ID')}</p>
        </div>
    `;
}

/**
 * Membuat elemen loading jika belum ada
 */
function createLoadingElement() {
    const loadingEl = document.createElement('div');
    loadingEl.id = 'loading';
    loadingEl.className = 'loading-overlay hidden';
    document.body.appendChild(loadingEl);
    return loadingEl;
}

/**
 * Format angka ke format rupiah
 */
function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID').format(amount);
}

/**
 * Format tanggal ke format Indonesia
 */
function formatDate(dateString) {
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString('id-ID', options);
}

// ==================== VALIDASI ====================

/**
 * Validasi form pembayaran
 */
function validatePaymentForm() {
    const amount = document.getElementById('amount').value;
    const customerName = document.getElementById('customer-name').value;

    if (!selectedMethod) {
        showNotification('Pilih metode pembayaran!', 'error');
        return false;
    }

    if (!amount || amount <= 0) {
        showNotification('Masukkan jumlah pembayaran yang valid!', 'error');
        return false;
    }

    if (!customerName || customerName.trim() === '') {
        showNotification('Masukkan nama Anda!', 'error');
        return false;
    }

    return true;
}

// ==================== EXPORT (jika menggunakan module) ====================
// Jika Anda menggunakan module JavaScript, uncomment baris di bawah
// export { loadPaymentMethods, processPayment, copyToClipboard };