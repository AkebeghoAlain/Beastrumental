import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import api from '../../services/api';

export default function SupportManagement() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await api.get('/admin/support-requests');
      setRequests(response.data.requests);
    } catch (error) {
      console.error('Error fetching support requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (requestId, status) => {
    try {
      await api.put(`/admin/support-requests/${requestId}`, { status });
      fetchRequests();
    } catch (error) {
      console.error('Error updating request:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Support Management</h1>
          <p className="text-muted-foreground">Manage user support requests</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <AlertCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No support requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div key={request._id} className="bg-card border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">{request.subject}</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      From: {request.userName} ({request.userEmail})
                    </p>
                    <p className="text-sm mb-3">{request.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(request.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className={`px-3 py-1 text-xs rounded-full ${
                    request.status === 'open' ? 'bg-red-100 text-red-700' :
                    request.status === 'in_progress' ? 'bg-yellow-100 text-yellow-700' :
                    request.status === 'resolved' ? 'bg-green-100 text-green-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {request.status}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => updateStatus(request._id, 'in_progress')}
                    disabled={request.status !== 'open'}
                  >
                    In Progress
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => updateStatus(request._id, 'resolved')}
                    disabled={request.status === 'resolved'}
                  >
                    Resolve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

