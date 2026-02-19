import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Download, Clock } from 'lucide-react';
import ReviewModal from '../../components/ReviewModal';
import api from '../../services/api';

export default function MyPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  useEffect(() => {
    fetchPurchases();
  }, []);

  const fetchPurchases = async () => {
    try {
      const response = await api.get('/transactions/my-purchases');
      setPurchases(response.data.transactions);
    } catch (error) {
      console.error('Error fetching purchases:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadBeat = async (beat, transaction) => {
    if (!beat) {
      alert('Beat no longer available');
      return;
    }

    try {
      // Get the authentication token
      const token = localStorage.getItem('token');
      
      // Create a download link
      const response = await fetch(`http://localhost:5000/api/beats/${beat._id}/download`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.error || 'Failed to download beat');
        return;
      }

      // Get the blob from response
      const blob = await response.blob();
      
      // Create a download link and trigger it
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${beat.title.replace(/[^a-z0-9]/gi, '_')}.mp3`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      // Show review modal after successful download
      setSelectedTransaction(transaction);
      setShowReviewModal(true);
      
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download beat. Please try again.');
    }
  };

  const getTimeRemaining = (soldAt) => {
    const deleteTime = new Date(soldAt).getTime() + (24 * 60 * 60 * 1000);
    const now = Date.now();
    const remaining = deleteTime - now;
    
    if (remaining <= 0) return 'Expired';
    
    const hours = Math.floor(remaining / (60 * 60 * 1000));
    return `${hours}h remaining`;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">My Purchases</h1>
          <p className="text-muted-foreground">Download your purchased beats within 24 hours</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : purchases.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <p className="text-muted-foreground">No purchases yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {purchases.map((transaction) => (
              <div key={transaction._id} className="bg-card border rounded-lg p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-xl mb-1">{transaction.beatTitle}</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      by 
                      <Link 
                        to={`/customer/producer/${typeof transaction.producer === 'object' ? transaction.producer._id : transaction.producer}`}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block"
                      >
                        {transaction.producerName}
                      </Link>
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-semibold">{transaction.amount} FCFA</span>
                      <span className="text-muted-foreground">
                        {new Date(transaction.createdAt).toLocaleDateString()}
                      </span>
                      {transaction.beat && (
                        <span className="flex items-center gap-1 text-orange-600">
                          <Clock className="h-4 w-4" />
                          {getTimeRemaining(transaction.beat.soldAt)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button 
                    onClick={() => downloadBeat(transaction.beat, transaction)}
                    disabled={!transaction.beat}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedTransaction && (
        <ReviewModal
          producer={{ _id: selectedTransaction.producer, name: selectedTransaction.producerName }}
          beat={{ _id: selectedTransaction.beat._id, title: selectedTransaction.beatTitle }}
          onClose={() => setShowReviewModal(false)}
          onSubmit={() => {
            fetchPurchases();
          }}
        />
      )}
    </Layout>
  );
}

