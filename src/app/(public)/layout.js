import Footer from "@/components/navbar/footer";
import Navbar from "@/components/navbar/navbar";

export default function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
