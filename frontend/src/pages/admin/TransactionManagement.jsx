import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Banknote } from 'lucide-react';
import api from '../../services/api';

export default function TransactionManagement() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/transactions');
      setTransactions(response.data.transactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Transaction Management</h1>
          <p className="text-muted-foreground">View all platform transactions</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <Banknote className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No transactions yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div key={transaction._id} className="bg-card border rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">{transaction.beatTitle}</h3>
                    <p className="text-sm text-muted-foreground">
                      {transaction.buyerName} → {transaction.producerName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(transaction.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">{transaction.amount} FCFA</p>
                    <p className="text-xs text-muted-foreground">
                      Commission: {transaction.commission.toFixed(2)} FCFA ({(transaction.commissionRate * 100).toFixed(0)}%)
                    </p>
                    <p className="text-xs text-green-600">
                      Producer: {transaction.producerEarnings.toFixed(2)} FCFA
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

