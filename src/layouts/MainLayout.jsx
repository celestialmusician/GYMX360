import { Suspense } from 'react';
import { Outlet } from 'react-router';
import Navbar from '@/components/Navbar.jsx';
import Footer from '@/components/Footer.jsx';
import { PageLoader } from '@/components/common/PageLoader.jsx';
import '@/styles/site.css';

export default function MainLayout() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      <Footer />
    </>
  );
}
