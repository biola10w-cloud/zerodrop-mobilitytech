import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import RequireAuth from './components/RequireAuth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import OpsMap from './pages/OpsMap';
import Cities from './pages/Cities';
import QualityControl from './pages/QualityControl';
import Disputes from './pages/Disputes';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/ops-map" element={<OpsMap />} />
            <Route path="/cities" element={<Cities />} />
            <Route path="/quality" element={<QualityControl />} />
            <Route path="/disputes" element={<Disputes />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
