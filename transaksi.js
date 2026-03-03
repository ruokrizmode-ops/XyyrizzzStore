// api/transaction/[id].js - API dengan parameter dinamis
export default function handler(req, res) {
    const { id } = req.query; // Mengambil ID dari URL
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    if (req.method === 'GET') {
        // Contoh data transaksi berdasarkan ID
        const transactions = {
            'TRX-001': {
                id: 'TRX-001',
                method: 'Dana',
                amount: 50000,
                status: 'success',
                date: '2024-01-15'
            },
            'TRX-002': {
                id: 'TRX-002',
                method: 'Gopay',
                amount: 75000,
                status: 'pending',
                date: '2024-01-16'
            }
        };

        const transaction = transactions[id];
        
        if (transaction) {
            res.status(200).json({
                success: true,
                data: transaction
            });
        } else {
            res.status(404).json({
                success: false,
                message: 'Transaksi tidak ditemukan'
            });
        }
    }
}