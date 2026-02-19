import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { TrendingUp, Music, Banknote, Heart, Play, Upload, Users, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { getFollowing, getFollowers } from '../../services/followService';

export default function ProducerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalBeats: 0,
    beatsInStock: 0,
    beatsSold: 0,
    totalRevenue: 0,
    totalLikes: 0,
    totalPlays: 0,
    followersCount: 0,
    followingCount: 0
  });
  const [recentBeats, setRecentBeats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch user stats
      const userResponse = await api.get('/auth/me');
      const userData = userResponse.data.user;

      // Fetch producer's beats
      const beatsResponse = await api.get(`/beats/producer/${user.id}`);
      const beats = beatsResponse.data.beats;

      // Fetch sales
      const salesResponse = await api.get('/transactions/my-sales');
      const sales = salesResponse.data.transactions;

      // Fetch followers and following
      let followersCount = 0;
      let followingCount = 0;
      try {
        const followersData = await getFollowers(user.id);
        followersCount = followersData.count || 0;
        
        const followingData = await getFollowing();
        followingCount = followingData.count || 0;
      } catch (error) {
        console.error('Error fetching follow data:', error);
      }

      setStats({
        totalBeats: userData.uploadedBeatsCount,
        beatsInStock: beats.length,
        beatsSold: sales.length,
        totalRevenue: userData.totalRevenue,
        totalLikes: userData.totalLikes,
        totalPlays: userData.totalPlays,
        followersCount,
        followingCount
      });

      setRecentBeats(beats.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className="bg-card border rounded-lg p-6 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-center justify-between mb-2">
        <span className="text-muted-foreground text-sm">{label}</span>
        <div className={`h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center`}>
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
      <p className="text-3xl font-bold">{value}</p>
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
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Producer Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {user?.name}</p>
          </div>
          <Link to="/producer/upload">
            <Button size="lg" className="transition-all duration-200 hover:scale-105">
              <Upload className="h-4 w-4 mr-2" />
              Upload Content
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={Music}
            label="Total Beats"
            value={stats.totalBeats}
          />
          <StatCard
            icon={TrendingUp}
            label="Beats Sold"
            value={stats.beatsSold}
          />
          <StatCard
            icon={Banknote}
            label="Total Revenue"
            value={`${stats.totalRevenue.toFixed(2)} FCFA`}
          />
          <StatCard
            icon={Heart}
            label="Total Likes"
            value={stats.totalLikes}
          />
          <StatCard
            icon={Play}
            label="Total Plays"
            value={stats.totalPlays}
          />
          <StatCard
            icon={Music}
            label="In Stock"
            value={stats.beatsInStock}
          />
          <StatCard
            icon={Users}
            label="Followers"
            value={stats.followersCount}
          />
          <StatCard
            icon={UserPlus}
            label="Following"
            value={stats.followingCount}
          />
        </div>

        {/* Subscription Info */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-6 transition-all duration-300 hover:shadow-md">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold mb-1">
                Current Plan: <span className="text-primary capitalize">{user?.subscriptionPlan}</span>
              </h3>
              <p className="text-muted-foreground">
                {user?.subscriptionPlan === 'free' && 'Upload up to 5 beats • 20% commission'}
                {user?.subscriptionPlan === 'pro' && 'Upload up to 50 beats • 10% commission'}
                {user?.subscriptionPlan === 'premium' && 'Unlimited beats • 5% commission'}
              </p>
            </div>
            <Link to="/producer/subscriptions">
              <Button variant="outline" className="transition-all duration-200 hover:scale-105">Manage Plan</Button>
            </Link>
          </div>
        </div>

        {/* Recent Beats */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Recent Beats</h2>
            <Link to="/producer/my-beats">
              <Button variant="ghost" className="transition-all duration-200 hover:scale-105">View All</Button>
            </Link>
          </div>

          {recentBeats.length === 0 ? (
            <div className="text-center py-12 bg-card border rounded-lg transition-all duration-300 hover:shadow-md">
              <Music className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No content yet</h3>
              <p className="text-muted-foreground mb-6">Upload your first beat or sample pack to get started</p>
              <Link to="/producer/upload">
                <Button className="transition-all duration-200 hover:scale-105">Upload Content</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentBeats.map((beat) => (
                <div key={beat._id} className="bg-card border rounded-lg p-4 transition-all duration-300 hover:shadow-md hover:-translate-y-1">
                  <h3 className="font-semibold mb-1">{beat.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{beat.genre} • {beat.bpm} BPM</p>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-lg">{beat.price} FCFA</span>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span>❤️ {beat.likesCount}</span>
                      <span>▶️ {beat.plays}</span>
                    </div>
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

