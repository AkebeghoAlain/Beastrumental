import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    // Load cart count from localStorage on mount
    updateCartCount();

    // Listen for storage changes (cart updates from other tabs/components)
    const handleStorageChange = (e) => {
      if (e.key === 'cart') {
        updateCartCount();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Custom event for same-tab updates
    const handleCartUpdate = () => {
      updateCartCount();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, []);

  const updateCartCount = () => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const cartIds = JSON.parse(savedCart);
        setCartCount(Array.isArray(cartIds) ? cartIds.length : 0);
      } catch (error) {
        console.error('Error parsing cart:', error);
        setCartCount(0);
      }
    } else {
      setCartCount(0);
    }
  };

  const addToCart = (beatId) => {
    const savedCart = localStorage.getItem('cart');
    let cartIds = [];
    
    if (savedCart) {
      try {
        cartIds = JSON.parse(savedCart);
      } catch (error) {
        console.error('Error parsing cart:', error);
      }
    }

    if (!cartIds.includes(beatId)) {
      cartIds.push(beatId);
      localStorage.setItem('cart', JSON.stringify(cartIds));
      setCartCount(cartIds.length);
      
      // Dispatch custom event for same-tab updates
      window.dispatchEvent(new Event('cartUpdated'));
    }
  };

  const removeFromCart = (beatId) => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const cartIds = JSON.parse(savedCart);
        const newCart = cartIds.filter(id => id !== beatId);
        localStorage.setItem('cart', JSON.stringify(newCart));
        setCartCount(newCart.length);
        
        // Dispatch custom event for same-tab updates
        window.dispatchEvent(new Event('cartUpdated'));
      } catch (error) {
        console.error('Error updating cart:', error);
      }
    }
  };

  const clearCart = () => {
    localStorage.removeItem('cart');
    setCartCount(0);
    
    // Dispatch custom event for same-tab updates
    window.dispatchEvent(new Event('cartUpdated'));
  };

  return (
    <CartContext.Provider value={{ 
      cartCount, 
      addToCart, 
      removeFromCart, 
      clearCart,
      updateCartCount
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
