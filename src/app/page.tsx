import React from 'react';
import { Navbar } from '@/components/landing/navbar';
import { Hero } from '@/components/landing/hero';
import { Programs } from '@/components/landing/programs';
import { Facilities } from '@/components/landing/facilities';
import { TuitionCalculator } from '@/components/landing/tuition-calculator';
import { Testimonials } from '@/components/landing/testimonials';
import { Footer } from '@/components/landing/footer';

export const metadata = {
  title: 'Prathibha Pre-School & Daycare | Smart Early Childhood Education',
  description: 'Sri Lanka’s leading smart preschool and daycare center. Featuring real-time parent updates, qualified teachers, STEM curriculum, and safe modern facilities.',
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
      <Navbar />
      <main>
        <Hero />
        <Programs />
        <Facilities />
        <div id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <TuitionCalculator />
        </div>
        <Testimonials />
      </main>
      <Footer />
    </div>
  );
}
