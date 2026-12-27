import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ShoppingProvider } from '@/features/cart/shopping-provider'
import { AnalyticsProvider } from '@/lib/analytics/provider'
export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShoppingProvider>
      <div className="storefront">
        <AnalyticsProvider />
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </div>
    </ShoppingProvider>
  )
}
