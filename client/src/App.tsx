import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppPreferencesProvider } from './context/AppPreferencesContext';
import { SiteLayout } from './components/layout/SiteLayout';
import { LandingPage } from './pages/LandingPage';
import { CategoryCatalogPage } from './pages/CategoryCatalogPage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ContactPage } from './pages/ContactPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <AppPreferencesProvider>
      <BrowserRouter>
        <ScrollToTop />
        <SiteLayout>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            {/* Dedicated SEO Category Landing Pages */}
            <Route path="/catalog" element={<CategoryCatalogPage />} />
            <Route path="/cars" element={<CategoryCatalogPage category="CAR" />} />
            <Route path="/motos" element={<CategoryCatalogPage category="MOTO" />} />
            <Route path="/apartments" element={<CategoryCatalogPage category="APARTMENT" />} />
            <Route path="/villas" element={<CategoryCatalogPage category="VILLA" />} />

            {/* Dedicated SEO Category Detail Pages */}
            <Route path="/cars/:slug" element={<ListingDetailPage expectedCategory="CAR" />} />
            <Route path="/motos/:slug" element={<ListingDetailPage expectedCategory="MOTO" />} />
            <Route
              path="/apartments/:slug"
              element={<ListingDetailPage expectedCategory="APARTMENT" />}
            />
            <Route path="/villas/:slug" element={<ListingDetailPage expectedCategory="VILLA" />} />

            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<LandingPage />} />
          </Routes>
        </SiteLayout>
      </BrowserRouter>
    </AppPreferencesProvider>
  );
}

export default App;
