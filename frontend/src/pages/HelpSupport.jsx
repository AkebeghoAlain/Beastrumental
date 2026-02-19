import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { HelpCircle } from 'lucide-react';
import api from '../services/api';

export default function HelpSupport() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await api.post('/admin/support-requests', formData);
      setSuccess(true);
      setFormData({ subject: '', message: '' });
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (error) {
      console.error('Error submitting support request:', error);
      alert('Error submitting request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <HelpCircle className="h-16 w-16 mx-auto mb-4 text-primary" />
          <h1 className="text-4xl font-bold mb-2">Help & Support</h1>
          <p className="text-muted-foreground">We're here to help you</p>
        </div>

        {success ? (
          <div className="bg-green-100 text-green-700 border border-green-200 rounded-lg p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Request Submitted!</h2>
            <p>We'll get back to you as soon as possible.</p>
          </div>
        ) : (
          <div className="bg-card border rounded-lg p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="What do you need help with?"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Describe your issue in detail..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  rows={6}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </form>
          </div>
        )}

        <div className="bg-muted/50 border rounded-lg p-6">
          <h3 className="font-semibold mb-3">Frequently Asked Questions</h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="font-medium">How do I purchase a beat?</p>
              <p className="text-muted-foreground">Browse beats, add to cart, and checkout with simulated payment.</p>
            </div>
            <div>
              <p className="font-medium">How long can I download my purchased beat?</p>
              <p className="text-muted-foreground">You have 24 hours from purchase to download your beat.</p>
            </div>
            <div>
              <p className="font-medium">How do I upgrade my producer plan?</p>
              <p className="text-muted-foreground">Go to Subscriptions page and select your desired plan.</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

