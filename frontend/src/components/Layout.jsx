import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useCart } from '../contexts/CartContext';
import { Button } from '@/components/ui/button';
import { 
  Music, 
  Home, 
  Upload, 
  ShoppingCart, 
  Heart, 
  Package, 
  TrendingUp, 
  CreditCard, 
  Users, 
  Settings, 
  Bell, 
  LogOut,
  Menu,
  X,
  Search,
  User
} from 'lucide-react';
import { useState } from 'react';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => {
    // Handle exact match for dashboard routes
    if (path === '/customer' || path === '/producer' || path === '/admin') {
      return location.pathname === path || location.pathname === `${path}/dashboard`;
    }
    // Handle other routes with startsWith for nested routes
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavItems = () => {
    if (user?.role === 'customer') {
      return [
        { icon: Home, label: 'Browse', path: '/customer' },
        { icon: Heart, label: 'Favorites', path: '/customer/favorites' },
        { icon: ShoppingCart, label: 'Cart', path: '/customer/cart' },
        { icon: Package, label: 'My Purchases', path: '/customer/purchases' },
      ];
    } else if (user?.role === 'producer') {
      return [
        { icon: Home, label: 'Dashboard', path: '/producer' },
        { icon: Search, label: 'Browse Beats', path: '/producer/browse' },
        { icon: Upload, label: 'Upload Content', path: '/producer/upload' },
        { icon: Music, label: 'My Beats', path: '/producer/my-beats' },
        { icon: TrendingUp, label: 'Sales & Earnings', path: '/producer/sales' },
        { icon: CreditCard, label: 'Subscriptions', path: '/producer/subscriptions' },
      ];
    } else if (user?.role === 'admin') {
      return [
        { icon: Home, label: 'Dashboard', path: '/admin' },
        { icon: Users, label: 'Users', path: '/admin/users' },
        { icon: Music, label: 'Beats', path: '/admin/beats' },
        { icon: TrendingUp, label: 'Transactions', path: '/admin/transactions' },
        { icon: Settings, label: 'Support', path: '/admin/support' },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <Music className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">Beastrumental</span>
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link key={item.path} to={item.path}>
                    <Button 
                      variant={active ? "default" : "ghost"} 
                      className={`gap-2 relative transition-all duration-200 ${active ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'hover:scale-105'}`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                      {item.label === 'Cart' && cartCount > 0 && (
                        <>
                          {cartCount <= 9 ? (
                            <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center ring-2 ring-background">
                              {cartCount}
                            </span>
                          ) : (
                            <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-background">
                              9+
                            </span>
                          )}
                        </>
                      )}
                    </Button>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/notifications">
              <Button variant="ghost" size="icon" className="relative transition-all duration-200 hover:scale-105">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <>
                    {unreadCount <= 9 ? (
                      <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center ring-2 ring-background">
                        {unreadCount}
                      </span>
                    ) : (
                      <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-background">
                        9+
                      </span>
                    )}
                  </>
                )}
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="ghost" size="icon" className="relative transition-all duration-200 hover:scale-105">
                {user?.profilePicture ? (
                  <div className="h-8 w-8 rounded-full overflow-hidden">
                    <img 
                      src={`${import.meta.env.VITE_API_URL}${user.profilePicture}`} 
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <User className="h-5 w-5" />
                )}
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="transition-all duration-200 hover:scale-105">
              <LogOut className="h-5 w-5" />
            </Button>
            
            {/* Mobile Menu Toggle */}
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden transition-all duration-200 hover:scale-105"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link 
                    key={item.path} 
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button 
                      variant={active ? "default" : "ghost"} 
                      className={`w-full justify-start gap-2 relative transition-all duration-200 ${active ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                      {item.label === 'Cart' && cartCount > 0 && (
                        <span className="ml-auto h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                          {cartCount <= 9 ? cartCount : '9+'}
                        </span>
                      )}
                    </Button>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}

