import Hero from "@/components/navbar/hero";
import Navbar from "@/components/navbar/navbar";
import FeaturedPackages from "@/components/packages/featured-packages";
import HowCaterProWorks from "@/components/home/how-caterpro-works";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <FeaturedPackages />
        <HowCaterProWorks />
      </main>
    </>
  );
}
