import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import { getMe } from '@/features/auth/authSlice';
import { ROLE_DASHBOARD_MAP } from '@/utils/constants';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import RolesSection from '@/components/landing/RolesSection';
import PricingSection from '@/components/landing/PricingSection';
import AboutSection from '@/components/landing/AboutSection';
import FAQSection from '@/components/landing/FAQSection';
import ContactSection from '@/components/landing/ContactSection';
import FinalCTASection from '@/components/landing/FinalCTASection';
import Footer from '@/components/landing/Footer';
import ScrollToTop from '@/components/common/ScrollToTop';

export default function HomePage() {
  const dispatch = useDispatch();
  const { user, token } = useAuth();

  useEffect(() => {
    if (token && !user) {
      dispatch(getMe());
    }
  }, [token, user, dispatch]);

  if (token && user?.role && ROLE_DASHBOARD_MAP[user.role]) {
    return <Navigate to={ROLE_DASHBOARD_MAP[user.role]} replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--sp-bg-main)] text-[var(--sp-text-main)]">
      <Navbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <RolesSection />
        <PricingSection />
        <AboutSection />
        <FAQSection />
        <ContactSection />
        <FinalCTASection />
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
}
