import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../components/ProtectedRoute';

const Dashboard = () => {
  const { user } = useAuth();
  return <Navigate to={getRoleHomePath(user?.role)} replace />;
};

export default Dashboard;
