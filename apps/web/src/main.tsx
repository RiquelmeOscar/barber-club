import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles/tokens.css';
import './styles/app.css';
import { lazy, StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createRoutesFromElements, Link, Navigate, Outlet, Route, RouterProvider, useLocation } from 'react-router';
import { Loading, Message, ToastProvider } from './components/ui.tsx';
import { useSession } from './lib/backend.ts';
import { BASE_PATH } from './lib/env.ts';
import Customer from './routes/Customer.tsx';
import Home from './routes/Home.tsx';

// Customers arrive from the QR with a phone: they only download their own screen.
const Booking = lazy(() => import('./routes/Booking.tsx'));
const Login = lazy(() => import('./routes/Login.tsx'));
const Panel = lazy(() => import('./routes/Panel.tsx'));
const Card = lazy(() => import('./routes/Card.tsx'));
const Admin = lazy(() => import('./routes/Admin.tsx'));
const Invitation = lazy(() => import('./routes/Invitation.tsx'));
const Privacy = lazy(() => import('./routes/Privacy.tsx'));

function Private({ children }: { children: ReactNode }) {
  const token = useSession();
  const { pathname, hash } = useLocation();
  return token ? children : <Navigate to="/login" replace state={{ next: pathname + hash }} />;
}

// A data router, so a screen can ask before losing unsaved changes.
const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<Suspense fallback={<main className="wrap"><Loading /></main>}><Outlet /></Suspense>}>
    <Route path="/" element={<Home />} />
    <Route path="/b/:slug" element={<Customer />} />
    <Route path="/b/:slug/turno" element={<Booking />} />
    <Route path="/privacidad" element={<Privacy />} />
    <Route path="/login" element={<Login />} />
    <Route path="/invitacion" element={<Private><Invitation /></Private>} />
    <Route path="/panel/:slug/*" element={<Private><Panel /></Private>} />
    <Route path="/tarjeta/:slug" element={<Private><Card /></Private>} />
    <Route path="/admin/*" element={<Private><Admin /></Private>} />
    <Route path="*" element={<Message title="No encontramos esa página"><Link to="/">Ir al inicio</Link></Message>} />
  </Route>,
), { basename: BASE_PATH || '/' });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);
