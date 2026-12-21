import Footer from "@/components/Footer";
import Header from "@/components/Header";
import EmailVerificationModal from "@/components/EmailVerificationModal";
import LaunchAnnouncementModal from "@/components/LaunchAnnouncementModal";
import HomeGlobalOfferModal from "@/components/globalOffers/HomeGlobalOfferModal";
import ActiveOrderFloatingPill from "@/components/ActiveOrderFloatingPill";
import { HomeModalsQueueProvider } from "@/context/HomeModalsQueueContext";

export default function RootLayout({ children }) {
  return (
    <HomeModalsQueueProvider>
      <main>
        <Header />
        <div className="pt-8 md:pt-9">{children}</div>
        <Footer />
        <LaunchAnnouncementModal />
        <EmailVerificationModal />
        <HomeGlobalOfferModal />
        <ActiveOrderFloatingPill />
      </main>
    </HomeModalsQueueProvider>
  );
}
