import Hero from "@/components/navbar/hero";
import Navbar from "@/components/navbar/navbar";
import FeaturedPackages from "@/components/packages/featured-packages";
import HowCaterProWorks from "@/components/home/how-caterpro-works";
import PopularCategories from "@/components/home/popular-categories";
import WhyChooseCaterPro from "@/components/home/why-choose-caterpro";
import CateringPartnerCta from "@/components/home/catering-partner-cta";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <FeaturedPackages />
        <PopularCategories />
        <HowCaterProWorks />
        <WhyChooseCaterPro />
        <CateringPartnerCta />
      </main>
    </>
  );
}
