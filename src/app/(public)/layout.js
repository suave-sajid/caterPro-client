import Footer from "@/components/footer";

export default function PublicLayout({ children }) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
