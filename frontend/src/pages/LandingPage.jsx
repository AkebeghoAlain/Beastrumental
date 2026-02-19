import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Music, TrendingUp, Shield, Zap } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Music className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">Beastrumental</h1>
          </div>
          <div className="flex gap-4">
            <Link to="/login">
              <Button variant="ghost" className="transition-all duration-200 hover:scale-105">Login</Button>
            </Link>
            <Link to="/register">
              <Button className="transition-all duration-200 hover:scale-105">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-5xl font-bold tracking-tight">
            Your Exclusive Beat Store
          </h2>
          <p className="text-xl text-muted-foreground">
            Buy and sell premium beats. One-time purchases, exclusive ownership. 
            Join thousands of producers and artists creating amazing music.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link to="/register?role=customer">
              <Button size="lg" className="text-lg transition-all duration-200 hover:scale-105">
                Browse Beats
              </Button>
            </Link>
            <Link to="/register?role=producer">
              <Button size="lg" variant="outline" className="text-lg transition-all duration-200 hover:scale-105">
                Sell Your Beats
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="bg-card p-6 rounded-lg border shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Music className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Exclusive Beats</h3>
            <p className="text-muted-foreground">
              Every beat is sold only once. Own it exclusively forever.
            </p>
          </div>

          <div className="bg-card p-6 rounded-lg border shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">For Producers</h3>
            <p className="text-muted-foreground">
              Upload, sell, and earn. Multiple subscription tiers available.
            </p>
          </div>

          <div className="bg-card p-6 rounded-lg border shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Secure & Safe</h3>
            <p className="text-muted-foreground">
              Your transactions and files are protected with industry-standard security.
            </p>
          </div>

          <div className="bg-card p-6 rounded-lg border shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Instant Access</h3>
            <p className="text-muted-foreground">
              Download your purchased beats immediately after purchase.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-2xl p-12 text-center transition-all duration-300 hover:shadow-xl">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join Beastrumental today and discover your next hit beat.
          </p>
          <Link to="/register">
            <Button size="lg" variant="secondary" className="text-lg transition-all duration-200 hover:scale-105">
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted/50 py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2025 Beastrumental. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

