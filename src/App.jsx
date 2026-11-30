import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { queryClientInstance } from '@/lib/query-client'
import { AuthProvider } from '@/lib/AuthContext';
import ScrollToTop from '@/lib/ScrollToTop';
import PageNotFound from '@/lib/PageNotFound';
import { pagesConfig } from './pages.config'

const { Pages, Layout, mainPage } = pagesConfig;

// Back-office chargé à part : les visiteurs du site ne téléchargent pas son code
const BackOffice = lazy(() => import('./backoffice/BackOffice'));
const BackOfficeLoading = () => <div className="min-h-screen bg-black" />;
const MainPage = Pages[mainPage];

const LayoutWrapper = ({ children, currentPageName }) => Layout
  ? <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <Routes>
            <Route
              path="/back-office/*"
              element={<Suspense fallback={<BackOfficeLoading />}><BackOffice /></Suspense>}
            />
            {/* Ancienne adresse de l'administration */}
            <Route path="/admin" element={<Navigate to="/back-office" replace />} />
            <Route
              path="/"
              element={<LayoutWrapper currentPageName={mainPage}><MainPage /></LayoutWrapper>}
            />
            {Object.entries(Pages).map(([path, Page]) => (
              <Route
                key={path}
                path={`/${path}`}
                element={<LayoutWrapper currentPageName={path}><Page /></LayoutWrapper>}
              />
            ))}
            <Route path="*" element={<LayoutWrapper currentPageName="NotFound"><PageNotFound /></LayoutWrapper>} />
          </Routes>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
