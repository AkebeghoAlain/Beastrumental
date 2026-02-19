import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Trash2, ShoppingBag, User, Music, DollarSign, FileArchive } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../contexts/CartContext';

export default function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [currentBeatIndex, setCurrentBeatIndex] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState(null);
  const navigate = useNavigate();
  const { clearCart, updateCartCount } = useCart();

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const savedCart = localStorage.getItem('cart');
      if (!savedCart) {
        setLoading(false);
        return;
      }

      const cartIds = JSON.parse(savedCart);
      
      // For each item, we need to determine if it's a beat or sample pack
      // Since we don't store type info, we'll try to fetch as beat first,
      // and if that fails, try as sample pack
      const cartItems = [];
      
      for (const id of cartIds) {
        try {
          // Try to fetch as a beat first
          const beatResponse = await api.get(`/beats/${id}`);
          cartItems.push({
            ...beatResponse.data.beat,
            itemType: 'beat'
          });
        } catch (beatError) {
          try {
            // If beat fetch fails, try as sample pack
            const samplePackResponse = await api.get(`/samplepacks/${id}`);
            cartItems.push({
              ...samplePackResponse.data.samplePack,
              itemType: 'samplepack',
              // Map sample pack fields to match beat fields for consistent display
              title: samplePackResponse.data.samplePack.title,
              producerName: samplePackResponse.data.samplePack.producer?.name || 'Unknown Producer',
              producer: samplePackResponse.data.samplePack.producer?._id || samplePackResponse.data.samplePack.producer,
              coverArt: samplePackResponse.data.samplePack.coverArt,
              genre: samplePackResponse.data.samplePack.genre,
              price: samplePackResponse.data.samplePack.price,
              bpm: 'N/A' // Sample packs don't have BPM
            });
          } catch (samplePackError) {
            console.error(`Error loading item ${id} as either beat or sample pack:`, beatError, samplePackError);
          }
        }
      }
      
      setCartItems(cartItems);
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = (beatId) => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      const cartIds = JSON.parse(savedCart);
      const newCart = cartIds.filter(id => id !== beatId);
      localStorage.setItem('cart', JSON.stringify(newCart));
      setCartItems(cartItems.filter(item => item._id !== beatId));
      
      // Trigger cart update event
      window.dispatchEvent(new Event('cartUpdated'));
    }
  };

  const getTotalPrice = () => {
    return cartItems.reduce((sum, item) => sum + item.price, 0);
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    setCurrentBeatIndex(0);
    setShowCheckoutDialog(true);
  };

  const processSingleBeat = async () => {
    if (!phoneNumber || phoneNumber.trim() === '') {
      alert('Please enter your phone number');
      return;
    }

    const currentItem = cartItems[currentBeatIndex];
    setPurchasing(true);

    try {
      // Handle sample packs differently from beats
      if (currentItem.itemType === 'samplepack') {
        alert('Sample pack purchases are not yet implemented. Please contact support.');
        setPurchasing(false);
        return;
      }

      // Handle beats (existing functionality)
      const response = await api.post('/transactions/purchase', {
        beatId: currentItem._id,
        paymentDetails: { phoneNumber: phoneNumber.trim() }
      });

      if (response.data.requiresConfirmation) {
        setPendingTransaction(response.data);
        setVerifying(true);
        // Start polling for payment verification
        pollPaymentStatus(response.data.transactionDbId, response.data.transactionId, response.data.beatId);
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      alert(error.response?.data?.error || 'Error processing payment');
      setPurchasing(false);
    }
  };

  const pollPaymentStatus = async (transactionDbId, transactionId, beatId) => {
    let attempts = 0;
    const maxAttempts = 20; // Poll for up to 2 minutes (20 * 6 seconds)

    const checkStatus = async () => {
      try {
        const response = await api.post('/transactions/verify-purchase-payment', {
          transactionDbId,
          transactionId,
          beatId
        });

        if (response.data.verified) {
          // Payment successful
          setVerifying(false);
          setPendingTransaction(null);
          
          // Remove current item from cart
          removeFromCart(cartItems[currentBeatIndex]._id);
          
          // Check if there are more items to process
          if (currentBeatIndex < cartItems.length - 1) {
            setCurrentBeatIndex(currentBeatIndex + 1);
            setPurchasing(false);
            const itemType = cartItems[currentBeatIndex].itemType === 'samplepack' ? 'Sample pack' : 'Beat';
            alert(`${itemType} "${cartItems[currentBeatIndex].title}" purchased successfully! Proceeding to next item...`);
          } else {
            // All items processed
            clearCart();
            setShowCheckoutDialog(false);
            const hasSamplePacks = cartItems.some(item => item.itemType === 'samplepack');
            if (hasSamplePacks) {
              alert('All items purchased successfully! Note: Sample pack purchases may require manual processing.');
            } else {
              alert('All beats purchased successfully!');
            }
            navigate('/customer/purchases');
          }
        } else if (response.data.pending) {
          // Payment still pending
          attempts++;
          if (attempts < maxAttempts) {
            setTimeout(checkStatus, 6000); // Check again in 6 seconds
          } else {
            setVerifying(false);
            setPurchasing(false);
            alert('Payment verification timeout. Please check your purchases page.');
          }
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
        setVerifying(false);
        setPurchasing(false);
        alert(error.response?.data?.message || 'Error verifying payment');
      }
    };

    checkStatus();
  };

  const skipToNext = () => {
    if (currentBeatIndex < cartItems.length - 1) {
      setCurrentBeatIndex(currentBeatIndex + 1);
      setPhoneNumber('');
      setPurchasing(false);
      setVerifying(false);
      setPendingTransaction(null);
    } else {
      setShowCheckoutDialog(false);
      setPhoneNumber('');
      setPurchasing(false);
      setVerifying(false);
      setPendingTransaction(null);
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
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Shopping Cart</h1>
          <p className="text-muted-foreground">Review your items before checkout</p>
        </div>

        {cartItems.length === 0 ? (
          <div className="text-center py-12 bg-card border rounded-lg">
            <ShoppingBag className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-semibold mb-2">Your cart is empty</h2>
            <p className="text-muted-foreground mb-6">Add some beats or sample packs to get started</p>
            <Button onClick={() => navigate('/customer')}>Browse Beats</Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {cartItems.map((beat) => (
                <div key={beat._id} className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 group">
                  {/* Beat Cover */}
                  <div className="relative aspect-square bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center overflow-hidden">
                    {beat.coverArt && beat.coverArt !== '/uploads/default-cover.jpg' ? (
                      <img 
                        src={`http://localhost:5000${beat.coverArt}`} 
                        alt={beat.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="text-6xl bg-gradient-to-br from-primary/20 to-primary/5 w-full h-full flex items-center justify-center">
                        🎵
                      </div>
                    )}
                  </div>
                  
                  {/* Beat Info */}
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-bold text-lg truncate group-hover:text-primary transition-colors">{beat.title}</h3>
                      <Link 
                        to={`/customer/producer/${typeof beat.producer === 'object' ? beat.producer._id : beat.producer}`}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block mt-1"
                      >
                        by {beat.producerName}
                      </Link>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-medium">{beat.genre}</span>
                        {beat.bpm !== 'N/A' && (
                          <span className="text-muted-foreground text-xs">{beat.bpm} BPM</span>
                        )}
                        {beat.itemType === 'samplepack' && (
                          <span className="text-muted-foreground text-xs">Sample Pack</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xl font-bold text-primary">{beat.price} FCFA</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeFromCart(beat._id)}
                        className="hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-card border rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xl font-semibold">Total</span>
                <span className="text-3xl font-bold">{getTotalPrice().toFixed(2)} FCFA</span>
              </div>
              <Button 
                className="w-full" 
                size="lg"
                onClick={handleCheckout}
                disabled={purchasing}
              >
                Proceed to Checkout
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">
                You will be prompted to enter payment details for each item.
              </p>
            </div>
          </>
        )}
      </div>

      {/* Checkout Dialog */}
      <Dialog open={showCheckoutDialog} onOpenChange={setShowCheckoutDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Checkout - {cartItems[currentBeatIndex]?.itemType === 'samplepack' ? 'Sample Pack' : 'Beat'} {currentBeatIndex + 1} of {cartItems.length}
            </DialogTitle>
            <DialogDescription>
              Enter your mobile money details to complete the purchase
            </DialogDescription>
          </DialogHeader>
          
          {cartItems[currentBeatIndex] && (
            <div className="space-y-6">
              {/* Beat Details */}
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  {cartItems[currentBeatIndex]?.itemType === 'samplepack' ? (
                    <FileArchive className="h-4 w-4 text-primary" />
                  ) : (
                    <Music className="h-4 w-4 text-primary" />
                  )}
                  <div>
                    <p className="font-semibold">{cartItems[currentBeatIndex].title}</p>
                    <p className="text-sm text-muted-foreground">
                      {cartItems[currentBeatIndex].genre}
                      {cartItems[currentBeatIndex].bpm !== 'N/A' && ` • ${cartItems[currentBeatIndex].bpm} BPM`}
                      {cartItems[currentBeatIndex]?.itemType === 'samplepack' && ` • Sample Pack`}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Producer</p>
                    <Link 
                      to={`/customer/producer/${typeof cartItems[currentBeatIndex].producer === 'object' ? cartItems[currentBeatIndex].producer._id : cartItems[currentBeatIndex].producer}`}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer inline-block"
                    >
                      {cartItems[currentBeatIndex].producerName}
                    </Link>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Price</p>
                    <p className="text-lg font-bold">{cartItems[currentBeatIndex].price} FCFA</p>
                  </div>
                </div>
              </div>

              {/* Payment Form */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Mobile Money Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    placeholder="e.g., 237671234567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={purchasing || verifying}
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter your MTN Mobile Money or Orange Money number
                  </p>
                </div>

                {verifying && pendingTransaction && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-blue-900 mb-1">Payment Pending</p>
                    <p className="text-xs text-blue-700">
                      Please check your phone and approve the payment request. We're waiting for confirmation...
                    </p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    onClick={processSingleBeat}
                    disabled={purchasing || verifying || !phoneNumber.trim()}
                    className="flex-1"
                  >
                    {verifying ? 'Verifying...' : purchasing ? 'Processing...' : 'Pay Now'}
                  </Button>
                  
                  {!purchasing && !verifying && currentBeatIndex < cartItems.length - 1 && (
                    <Button
                      variant="outline"
                      onClick={skipToNext}
                    >
                      Skip
                    </Button>
                  )}
                </div>

                <p className="text-xs text-center text-muted-foreground">
                  Using {import.meta.env.VITE_USE_MOCK_PAYMENT === 'true' ? 'Mock' : 'MeSomb'} payment gateway
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

