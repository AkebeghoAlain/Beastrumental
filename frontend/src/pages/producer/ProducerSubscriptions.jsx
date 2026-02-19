import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, AlertCircle, CheckCircle, Loader2, RefreshCw } from 'lucide-react';
import api from '../../services/api';

export default function ProducerSubscriptions() {
  const { user, updateUser } = useAuth();
  const [plans, setPlans] = useState({});
  const [currentPlan, setCurrentPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [paymentPending, setPaymentPending] = useState(false);
  const [pendingTransactionId, setPendingTransactionId] = useState(null);
  const [pendingTransactionDbId, setPendingTransactionDbId] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [paymentService, setPaymentService] = useState('');

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const [plansResponse, myPlanResponse] = await Promise.all([
        api.get('/subscriptions/plans'),
        api.get('/subscriptions/my-plan')
      ]);

      setPlans(plansResponse.data.plans);
      setCurrentPlan(myPlanResponse.data);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const upgradePlan = async (planName) => {
    // For free plan, upgrade directly
    if (planName === 'free') {
      if (!confirm(`Switch to ${planName} plan?`)) return;
      
      setUpgrading(true);
      try {
        const response = await api.post('/subscriptions/upgrade', { plan: planName });
        
        // Update user context
        const updatedUser = { ...user, subscriptionPlan: planName };
        updateUser(updatedUser);
        
        alert(response.data.message);
        fetchPlans();
      } catch (error) {
        console.error('Error upgrading plan:', error);
        alert(error.response?.data?.error || 'Error upgrading plan');
      } finally {
        setUpgrading(false);
      }
      return;
    }

    // For paid plans, show payment form
    setSelectedPlan(planName);
    setShowPaymentForm(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    
    if (!phoneNumber) {
      alert('Please enter your phone number for mobile money payment');
      return;
    }

    setUpgrading(true);
    try {
      const response = await api.post('/subscriptions/upgrade', { 
        plan: selectedPlan,
        paymentDetails: {
          phoneNumber: phoneNumber
        }
      });
      
      // Check if payment is pending (MeSomb flow)
      if (response.data.paymentPending) {
        setPendingTransactionId(response.data.transactionId);
        setPendingTransactionDbId(response.data.transactionDbId);
        setPaymentService(response.data.paymentInfo?.service || 'Mobile Money');
        setPaymentPending(true);
        setShowPaymentForm(false);
        alert(response.data.message);
      } else {
        // Payment completed immediately
        const updatedUser = { ...user, subscriptionPlan: selectedPlan };
        updateUser(updatedUser);
        
        alert(response.data.message);
        setShowPaymentForm(false);
        setSelectedPlan(null);
        fetchPlans();
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      const errorMessage = error.response?.data?.error || 'Error processing payment';
      alert(errorMessage);
    } finally {
      setUpgrading(false);
    }
  };

  const verifyPayment = async () => {
    if (!pendingTransactionId || !pendingTransactionDbId) {
      alert('No pending transaction to verify');
      return;
    }

    setVerifying(true);
    try {
      const response = await api.post('/subscriptions/verify-payment', {
        transactionId: pendingTransactionId,
        transactionDbId: pendingTransactionDbId
      });

      if (response.data.verified) {
        // Payment verified and subscription activated
        const updatedUser = { 
          ...user, 
          subscriptionPlan: response.data.subscription.plan 
        };
        updateUser(updatedUser);
        
        alert(response.data.message);
        setPaymentPending(false);
        setPendingTransactionId(null);
        setPendingTransactionDbId(null);
        fetchPlans();
      } else if (response.data.pending) {
        // Still pending
        alert(response.data.message);
      } else {
        // Payment failed
        alert(response.data.message || 'Payment verification failed');
        setPaymentPending(false);
        setPendingTransactionId(null);
        setPendingTransactionDbId(null);
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      alert(error.response?.data?.error || 'Error verifying payment');
    } finally {
      setVerifying(false);
    }
  };

  const cancelPayment = () => {
    if (paymentPending) {
      if (!confirm('Are you sure you want to cancel? Your payment may already be processing.')) {
        return;
      }
      setPaymentPending(false);
      setPendingTransactionId(null);
      setPendingTransactionDbId(null);
    }
    setShowPaymentForm(false);
    setSelectedPlan(null);
    setPhoneNumber(user?.phoneNumber || '');
  };

  const PlanCard = ({ name, details, isCurrentPlan }) => (
    <div className={`bg-card border rounded-lg p-6 ${isCurrentPlan ? 'ring-2 ring-primary' : ''}`}>
      {isCurrentPlan && (
        <div className="bg-primary text-primary-foreground text-sm font-semibold px-3 py-1 rounded-full inline-block mb-4">
          Current Plan
        </div>
      )}
      <h3 className="text-2xl font-bold mb-2 capitalize">{name}</h3>
      <p className="text-4xl font-bold mb-6">
        {details.price} FCFA
        <span className="text-lg text-muted-foreground">/month</span>
      </p>
      <ul className="space-y-3 mb-6">
        {details.features.map((feature, index) => (
          <li key={index} className="flex items-start gap-2">
            <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm">{feature}</span>
          </li>
        ))}
        <li className="flex items-start gap-2">
          <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
          <span className="text-sm">{details.commission * 100}% commission per sale</span>
        </li>
      </ul>
      {isCurrentPlan ? (
        <Button className="w-full" disabled>Active Plan</Button>
      ) : (
        <Button 
          className="w-full" 
          onClick={() => upgradePlan(name)}
          disabled={upgrading}
        >
          {upgrading ? 'Processing...' : 'Upgrade'}
        </Button>
      )}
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
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Subscription Plans</h1>
          <p className="text-muted-foreground">Choose the plan that fits your needs</p>
        </div>

        {/* Payment Pending Status */}
        {paymentPending && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-400 dark:border-yellow-600 rounded-lg p-6 max-w-2xl mx-auto">
            <div className="flex items-start gap-4">
              <Loader2 className="h-8 w-8 text-yellow-600 dark:text-yellow-400 animate-spin flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-yellow-900 dark:text-yellow-100 mb-2">
                  Payment Pending Approval
                </h3>
                <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-4">
                  Please check your phone and approve the {paymentService} Mobile Money payment request.
                  Once approved, click the button below to verify your payment.
                </p>
                <div className="bg-white dark:bg-gray-800 rounded p-3 mb-4 text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Transaction ID:</p>
                  <p className="font-mono text-xs break-all text-gray-900 dark:text-gray-100">{pendingTransactionId}</p>
                </div>
                <div className="flex gap-3">
                  <Button 
                    onClick={verifyPayment} 
                    disabled={verifying}
                    className="flex items-center gap-2"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Verify Payment
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={cancelPayment}
                    disabled={verifying}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Payment Form */}
        {showPaymentForm && selectedPlan && !paymentPending && (
          <div className="bg-card border rounded-lg p-6 max-w-md mx-auto">
            <h2 className="text-2xl font-bold mb-4">Complete Payment</h2>
            <div className="mb-4">
              <p className="text-sm text-muted-foreground mb-2">
                Plan: <span className="font-semibold capitalize">{selectedPlan}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Amount: <span className="font-semibold">{plans[selectedPlan]?.price} FCFA/month</span>
              </p>
            </div>
            
            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Mobile Money Phone Number</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+237 6XX XXX XXX"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Enter your MTN or Orange Money number
                </p>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-500 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-800 dark:text-blue-200">
                    <p className="font-semibold mb-1">How it works:</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs">
                      <li>Click "Proceed to Payment"</li>
                      <li>You'll receive a payment request on your phone</li>
                      <li>Approve the payment using your PIN</li>
                      <li>Click "Verify Payment" to activate your subscription</li>
                    </ol>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={upgrading} className="flex-1">
                  {upgrading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Proceed to Payment'
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={cancelPayment} disabled={upgrading}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Subscription Plans */}
        {!showPaymentForm && !paymentPending && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(plans).map(([name, details]) => (
                <PlanCard
                  key={name}
                  name={name}
                  details={details}
                  isCurrentPlan={currentPlan?.currentPlan === name}
                />
              ))}
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 text-center">
              <div className="flex items-start gap-3 text-left">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-semibold text-green-900 dark:text-green-100">
                    MeSomb Payment Gateway Integrated
                  </p>
                  <p className="text-sm text-green-800 dark:text-green-200">
                    Pay securely with MTN Mobile Money or Orange Money. Your subscription will be activated immediately after payment confirmation.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

