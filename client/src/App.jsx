import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Menu from './pages/Menu';
import CheckoutPage from './pages/CheckoutPage';
import Reservations from './pages/Reservations';
import OrderTracking from './pages/OrderTracking';
import BillPage from './pages/BillPage';
import DemoPaymentPage from './pages/DemoPaymentPage';
import ReceiptPage from './pages/ReceiptPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import WaiterDashboard from './pages/WaiterDashboard';
import KitchenDashboard from './pages/KitchenDashboard';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <AuthProvider>
          <Routes>
            {/* Public DineFlow Restaurant Website & QR Ordering */}
            <Route path="/" element={<Landing />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/menu/:tableId" element={<Menu />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/my-orders" element={<OrderTracking />} />
            <Route path="/track/:orderId" element={<OrderTracking />} />
            <Route path="/bill/:orderId" element={<BillPage />} />
            <Route path="/pay/:orderId" element={<DemoPaymentPage />} />
            <Route path="/receipt/:receiptId" element={<ReceiptPage />} />
            <Route path="/reservations" element={<Reservations />} />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Role-Based Protected Workspaces */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/waiter"
              element={
                <ProtectedRoute allowedRoles={['waiter', 'admin']}>
                  <WaiterDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/kitchen"
              element={
                <ProtectedRoute allowedRoles={['kitchen', 'admin']}>
                  <KitchenDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </Router>
    </MotionConfig>
  );
}

export default App;
