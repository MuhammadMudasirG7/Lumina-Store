import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Lumina // Curated — Technical Streetwear & Audio Hardware",
  description: "Modern curated e-commerce storefront built with Next.js",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <StoreProvider>
          <Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
            <Navbar />
          </Suspense>
          <CartDrawer />
          <main className="min-h-screen">{children}</main>
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
