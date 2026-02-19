import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { CartProvider } from './contexts/CartContext';
import './App.css';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BeatDetails from './pages/customer/BeatDetails';
import Cart from './pages/customer/Cart';
import MyPurchases from './pages/customer/MyPurchases';
import Favorites from './pages/customer/Favorites';
import ProducerProfile from './pages/customer/ProducerProfile';
import ProducerDashboard from './pages/producer/ProducerDashboard';
import UploadContent from './pages/producer/UploadBeat';
import MyBeats from './pages/producer/MyBeats';
import ProducerSubscriptions from './pages/producer/ProducerSubscriptions';
import SalesEarnings from './pages/producer/SalesEarnings';
import BrowseBeats from './pages/producer/BrowseBeats';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import BeatManagement from './pages/admin/BeatManagement';
import TransactionManagement from './pages/admin/TransactionManagement';
import SupportManagement from './pages/admin/SupportManagement';
import ProfileSettings from './pages/ProfileSettings';
import NotificationsPage from './pages/NotificationsPage';
import HelpSupport from './pages/HelpSupport';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={`/${user.role}`} replace /> : <LandingPage />} />
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to={`/${user.role}`} replace />} />
      <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to={`/${user.role}`} replace />} />
      
      {/* Customer Routes */}
      <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
      <Route path="/customer/dashboard" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
      <Route path="/customer/beat/:id" element={<ProtectedRoute allowedRoles={['customer']}><BeatDetails /></ProtectedRoute>} />
      <Route path="/customer/cart" element={<ProtectedRoute allowedRoles={['customer']}><Cart /></ProtectedRoute>} />
      <Route path="/customer/purchases" element={<ProtectedRoute allowedRoles={['customer']}><MyPurchases /></ProtectedRoute>} />
      <Route path="/customer/favorites" element={<ProtectedRoute allowedRoles={['customer']}><Favorites /></ProtectedRoute>} />
      <Route path="/customer/producer/:producerId" element={<ProtectedRoute allowedRoles={['customer']}><ProducerProfile /></ProtectedRoute>} />
      
      {/* Producer Routes */}
      <Route path="/producer" element={<ProtectedRoute allowedRoles={['producer']}><ProducerDashboard /></ProtectedRoute>} />
      <Route path="/producer/upload" element={<ProtectedRoute allowedRoles={['producer']}><UploadContent /></ProtectedRoute>} />
      <Route path="/producer/my-beats" element={<ProtectedRoute allowedRoles={['producer']}><MyBeats /></ProtectedRoute>} />
      <Route path="/producer/subscriptions" element={<ProtectedRoute allowedRoles={['producer']}><ProducerSubscriptions /></ProtectedRoute>} />
      <Route path="/producer/sales" element={<ProtectedRoute allowedRoles={['producer']}><SalesEarnings /></ProtectedRoute>} />
      <Route path="/producer/browse" element={<ProtectedRoute allowedRoles={['producer']}><BrowseBeats /></ProtectedRoute>} />
      <Route path="/producer/producer-profile/:producerId" element={<ProtectedRoute allowedRoles={['producer']}><ProducerProfile /></ProtectedRoute>} />
      <Route path="/producer/cart" element={<ProtectedRoute allowedRoles={['producer']}><Cart /></ProtectedRoute>} />
      
      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><UserManagement /></ProtectedRoute>} />
      <Route path="/admin/beats" element={<ProtectedRoute allowedRoles={['admin']}><BeatManagement /></ProtectedRoute>} />
      <Route path="/admin/transactions" element={<ProtectedRoute allowedRoles={['admin']}><TransactionManagement /></ProtectedRoute>} />
      <Route path="/admin/support" element={<ProtectedRoute allowedRoles={['admin']}><SupportManagement /></ProtectedRoute>} />
      
      {/* Shared Routes */}
      <Route path="/profile" element={<ProtectedRoute><ProfileSettings /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
      <Route path="/help" element={<HelpSupport />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

