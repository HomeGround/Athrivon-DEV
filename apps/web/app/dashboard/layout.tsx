import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Header />
      {/* Dashboard pages center their content rather than running full-bleed
          under the header like the landing hero does, so they need explicit
          clearance from the fixed header. */}
      <div className="flex flex-1 flex-col pt-28">{children}</div>
      <Footer />
    </>
  );
}
