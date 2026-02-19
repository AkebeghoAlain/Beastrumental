import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Users, Music, DollarSign, AlertCircle } from 'lucide-react';
import api from '../../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, sublabel, color }) => (
    <div className="bg-card border rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <span className="text-muted-foreground text-sm font-medium">{label}</span>
        <div className={`h-12 w-12 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
      <p className="text-4xl font-bold mb-1">{value}</p>
      {sublabel && <p className="text-sm text-muted-foreground">{sublabel}</p>}
    </div>
  );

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
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Platform overview and statistics</p>
        </div>

        {/* User Stats */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Users</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={Users}
              label="Total Users"
              value={stats?.users.total || 0}
              color="bg-blue-500"
            />
            <StatCard
              icon={Users}
              label="Customers"
              value={stats?.users.customers || 0}
              color="bg-green-500"
            />
            <StatCard
              icon={Users}
              label="Producers"
              value={stats?.users.producers || 0}
              color="bg-purple-500"
            />
          </div>
        </div>

        {/* Beat Stats */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Beats</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={Music}
              label="Total Beats"
              value={stats?.beats.total || 0}
              color="bg-cyan-500"
            />
            <StatCard
              icon={Music}
              label="In Stock"
              value={stats?.beats.inStock || 0}
              color="bg-emerald-500"
            />
            <StatCard
              icon={Music}
              label="Sold"
              value={stats?.beats.sold || 0}
              color="bg-orange-500"
            />
          </div>
        </div>

        {/* Sales Stats */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Sales</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={DollarSign}
              label="Total Transactions"
              value={stats?.sales.totalTransactions || 0}
              color="bg-indigo-500"
            />
            <StatCard
              icon={DollarSign}
              label="Total Sales"
              value={`$${stats?.sales.totalSales || '0.00'}`}
              color="bg-green-600"
            />
            <StatCard
              icon={DollarSign}
              label="Platform Commission"
              value={`$${stats?.sales.totalCommission || '0.00'}`}
              color="bg-purple-600"
            />
          </div>
        </div>

        {/* Support Stats */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Support</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={AlertCircle}
              label="Open Requests"
              value={stats?.support.openRequests || 0}
              color="bg-red-500"
            />
          </div>
        </div>
      </div>
    </Layout>
  );
}

