import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { Toaster } from 'react-hot-toast'; // Notifications ke liye

export default function App() {
  return (
    <BrowserRouter>
      {/* Ye line screen ke top-right mein success/error ke popups dikhayegi */}
      <Toaster position="top-right" />
      
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        {/* Agar koi galat URL daale, toh use login par bhej do */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}