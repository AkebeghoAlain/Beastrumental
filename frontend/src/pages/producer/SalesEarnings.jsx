import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Banknote, TrendingUp } from 'lucide-react';
import api from '../../services/api';

export default function SalesEarnings() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [balance, setBalance] = useState(0);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    fetchSalesData();
  }, []);

  const fetchSalesData = async () => {
    try {
      const [salesResponse, userResponse] = await Promise.all([
        api.get('/transactions/my-sales'),
        api.get('/auth/me')
      ]);

      setSales(salesResponse.data.transactions);
      setBalance(userResponse.data.user.totalRevenue);
    } catch (error) {
      console.error('Error fetching sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    
    const amount = parseFloat(withdrawAmount);
    if (amount <= 0 || amount > balance) {
      alert('Invalid withdrawal amount');
      return;
    }

    setWithdrawing(true);
    try {
      await api.post('/transactions/withdraw', { amount });
      alert('Withdrawal processed successfully!');
      setWithdrawAmount('');
      fetchSalesData();
    } catch (error) {
      console.error('Error withdrawing:', error);
      alert(error.response?.data?.error || 'Error processing withdrawal');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Sales & Earnings</h1>
          <p className="text-muted-foreground">Track your revenue and withdraw funds</p>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg p-8">
          <div className="flex items-center gap-3 mb-2">
            <Banknote className="h-8 w-8" />
            <span className="text-lg opacity-90">Available Balance</span>
          </div>
          <p className="text-5xl font-bold mb-6">{balance.toFixed(2)} FCFA</p>
          
          <form onSubmit={handleWithdraw} className="flex gap-3">
            <Input
              type="number"
              placeholder="Amount to withdraw"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              min="0"
              step="0.01"
              max={balance}
              className="bg-white/20 border-white/30 text-white placeholder:text-white/60"
            />
            <Button 
              type="submit" 
              variant="secondary"
              disabled={withdrawing || balance === 0}
            >
              {withdrawing ? 'Processing...' : 'Withdraw'}
            </Button>
          </form>
        </div>

        {/* Sales History */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Sales History</h2>
          
          {sales.length === 0 ? (
            <div className="text-center py-12 bg-card border rounded-lg">
              <TrendingUp className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No sales yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sales.map((sale) => (
                <div key={sale._id} className="bg-card border rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{sale.beatTitle}</h3>
                    <p className="text-sm text-muted-foreground">
                      Sold to {sale.buyerName} • {new Date(sale.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-green-600">+{sale.producerEarnings.toFixed(2)} FCFA</p>
                    <p className="text-xs text-muted-foreground">
                      Sale: {sale.amount} FCFA • Commission: {sale.commission.toFixed(2)} FCFA
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

