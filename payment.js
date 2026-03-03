// api/payment.js - API untuk metode pembayaran
export default function handler(req, res) {
    // Mengatur CORS agar bisa diakses dari frontend
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight request (OPTIONS)
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // GET request - mengambil daftar metode pembayaran
    if (req.method === 'GET') {
        const paymentMethods = [
            {
                id: 1,
                name: 'Dana',
                phone: '085624716251',
                type: 'e-wallet',
                logo: 'dana-logo.png'
            },
            {
                id: 2,
                name: 'Gopay',
                phone: '6285624716251',
                type: 'e-wallet',
                logo: 'gopay-logo.png'
            },
            {
                id: 3,
                name: 'QRIS',
                type: 'qris',
                description: 'Bisa scan pakai Dana, Gopay, OVO, dll',
                logo:
            }
        ];

        res.status(200).json({
            success: true,
            data: paymentMethods,
            message: 'Metode pembayaran berhasil diambil'
        });
    }
    
    // POST request - memproses pembayaran
    else if (req.method === 'POST') {
        try {
            const body = req.body;
            
            // Validasi input
            if (!body.method || !body.amount) {
                res.status(400).json({
                    success: false,
                    message: 'Metode pembayaran dan jumlah harus diisi'
                });
                return;
            }

            // Generate nomor transaksi
            const transactionId = 'TRX-' + Date.now() + '-' + 
                Math.random().toString(36).substring(2, 7).toUpperCase();

            // Response sukses
            res.status(200).json({
                success: true,
                data: {
                    transactionId: transactionId,
                    method: body.method,
                    amount: body.amount,
                    status: 'pending',
                    timestamp: new Date().toISOString()
                },
                message: 'Pembayaran sedang diproses'
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    }
    
    // Method tidak diizinkan
    else {
        res.status(405).json({
            success: false,
            message: 'Method tidak diizinkan'
        });
    }
}