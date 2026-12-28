import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Orders from './pages/Orders';
import Kitchen from './pages/Kitchen';
import Tables from './pages/Tables';
import Menu from './pages/Menu';
import Customers from './pages/Customers';
import Inventory from './pages/Inventory';
import Reservations from './pages/Reservations';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Waiter from './pages/Waiter';
import StaffAttendance from './pages/StaffAttendance';
import OnlineOrders from './pages/OnlineOrders';
import Offers from './pages/Offers';
import DayClose from './pages/DayClose';

function Protected({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RoleRoute({ roles, children }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) {
    return <Navigate to={user?.role === 'waiter' ? '/waiter' : '/'} replace />;
  }
  return children;
}

export default function App() {
  const { user } = useAuth();
  const staffRoles = ['owner', 'manager', 'cashier', 'captain', 'kitchen'];

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Protected><Layout /></Protected>}>
        <Route index element={user?.role === 'waiter' ? <Navigate to="/waiter" replace /> : <RoleRoute roles={['owner', 'manager', 'cashier']}><Dashboard /></RoleRoute>} />
        <Route path="waiter" element={<RoleRoute roles={['waiter']}><Waiter /></RoleRoute>} />
        <Route path="pos" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><POS /></RoleRoute>} />
        <Route path="orders" element={<RoleRoute roles={staffRoles}><Orders /></RoleRoute>} />
        <Route path="kitchen" element={<RoleRoute roles={staffRoles}><Kitchen /></RoleRoute>} />
        <Route path="tables" element={<RoleRoute roles={[...staffRoles, 'waiter']}><Tables /></RoleRoute>} />
        <Route path="menu" element={<RoleRoute roles={staffRoles}><Menu /></RoleRoute>} />
        <Route path="offers" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><Offers /></RoleRoute>} />
        <Route path="customers" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><Customers /></RoleRoute>} />
        <Route path="inventory" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><Inventory /></RoleRoute>} />
        <Route path="reservations" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><Reservations /></RoleRoute>} />
        <Route path="online-orders" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><OnlineOrders /></RoleRoute>} />
        <Route path="staff" element={<RoleRoute roles={['owner', 'manager']}><StaffAttendance /></RoleRoute>} />
        <Route path="reports" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><Reports /></RoleRoute>} />
        <Route path="day-close" element={<RoleRoute roles={['owner', 'manager', 'cashier']}><DayClose /></RoleRoute>} />
        <Route path="settings" element={<RoleRoute roles={['owner', 'manager']}><Settings /></RoleRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
