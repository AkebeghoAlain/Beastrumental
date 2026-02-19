import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Heart, ShoppingCart } from 'lucide-react';
import api from '../../services/api';

export default function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const response = await api.get('/users/favorites');
      setFavorites(response.data.favorites);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeFavorite = async (beatId) => {
    try {
      await api.post(`/users/favorites/${beatId}`);
      setFavorites(favorites.filter(beat => beat._id !== beatId));
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Favorites</h1>
          <p className="text-muted-foreground">Your liked beats</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <Heart className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-semibold mb-2">No favorites yet</h2>
            <p className="text-muted-foreground mb-6">Start liking beats to save them here</p>
            <Link to="/customer">
              <Button>Browse Beats</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {favorites.map((beat) => (
              <div key={beat._id} className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
                    <img src={`http://localhost:5000${beat.coverArt}`} alt={beat.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-6xl">🎵</div>
                  )}
                </div>
                <div className="p-2 space-y-2">
                  <div>
                    <h3 className="font-semibold text-sm truncate">{beat.title}</h3>
                    <Link 
                      to={`/customer/producer/${typeof beat.producer === 'object' ? beat.producer._id : beat.producer}`}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block truncate"
                    >
                      {beat.producer?.name}
                    </Link>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded text-xs">{beat.genre}</span>
                    <span className="text-muted-foreground">{beat.bpm} BPM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold">{beat.price} FCFA</span>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => removeFavorite(beat._id)}
                      >
                        <Heart className="h-4 w-4 fill-current" />
                      </Button>
                      <Button size="sm">
                        <ShoppingCart className="h-4 w-4" />
                      </Button>
                    </div>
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

