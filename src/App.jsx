import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import { Loading } from './components/States.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import SetPassword from './pages/SetPassword.jsx';
import Overview from './pages/Overview.jsx';
import Quotes from './pages/Quotes.jsx';
import Clients from './pages/Clients.jsx';
import ClientNew from './pages/ClientNew.jsx';
import ClientDetail from './pages/ClientDetail.jsx';
import Projects from './pages/Projects.jsx';
import ProjectNew from './pages/ProjectNew.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import Invoices from './pages/Invoices.jsx';
import InvoiceEditor from './pages/InvoiceEditor.jsx';
import InvoiceDetail from './pages/InvoiceDetail.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

function RequireAdmin({ children }) {
  const { account } = useAuth();
  const location = useLocation();
  if (account === undefined) return <Loading full />;
  if (!account) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/set-password" element={<SetPassword kind="invite" />} />
      <Route path="/reset-password" element={<SetPassword kind="reset" />} />
      <Route element={<RequireAdmin><Layout /></RequireAdmin>}>
        <Route index element={<Overview />} />
        <Route path="quotes" element={<Quotes />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/new" element={<ClientNew />} />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/new" element={<ProjectNew />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="invoices/new" element={<InvoiceEditor />} />
        <Route path="invoices/:id" element={<InvoiceDetail />} />
        <Route path="invoices/:id/edit" element={<InvoiceEditor />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
