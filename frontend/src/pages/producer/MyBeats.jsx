import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Music } from 'lucide-react';
import api from '../../services/api';

export default function MyBeats() {
  const { user } = useAuth();
  const [beats, setBeats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBeats();
  }, []);

  const fetchBeats = async () => {
    try {
      const response = await api.get(`/beats/producer/${user.id}`);
      setBeats(response.data.beats);
    } catch (error) {
      console.error('Error fetching beats:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteBeat = async (beatId) => {
    if (!confirm('Are you sure you want to delete this beat?')) return;

    try {
      await api.delete(`/beats/${beatId}`);
      setBeats(beats.filter(beat => beat._id !== beatId));
    } catch (error) {
      console.error('Error deleting beat:', error);
      alert(error.response?.data?.error || 'Error deleting beat');
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">My Beats</h1>
          <p className="text-muted-foreground">Manage your uploaded beats</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : beats.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <Music className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No beats uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {beats.map((beat) => (
              <div key={beat._id} className="bg-card border rounded-lg p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-xl mb-1">{beat.title}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                      <span className="bg-primary/10 text-primary px-2 py-1 rounded">{beat.genre}</span>
                      <span>{beat.bpm} BPM</span>
                      <span className="font-semibold text-foreground">{beat.price} FCFA</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span>❤️ {beat.likesCount || 0} likes</span>
                      <span>▶️ {beat.plays || 0} plays</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        beat.status === 'in_stock' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {beat.status === 'in_stock' ? 'In Stock' : 'Sold'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => deleteBeat(beat._id)}
                      disabled={beat.status === 'sold'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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

