'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Cinzel } from 'next/font/google';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';

const cinzel = Cinzel({ subsets: ['latin'] });

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log exception to error monitoring safely without PII
    console.error('[RUHQALAM System Error]:', error.message || error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 py-16 text-center space-y-8 animate-in fade-in">
      <div className="relative w-24 h-24 mx-auto rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shadow-2xl">
        <AlertTriangle className="w-12 h-12 text-red-500" strokeWidth={1.5} />
      </div>

      <div className="space-y-3 max-w-lg mx-auto">
        <span className="text-[10px] font-black tracking-[0.4em] text-gold uppercase">
          Temporary Interruption
        </span>
        <h1 className={`${cinzel.className} text-3xl sm:text-5xl font-black text-foreground tracking-tight uppercase leading-none`}>
          Something Went Wrong
        </h1>
        <p className="text-muted text-sm sm:text-base leading-relaxed">
          We encountered an unexpected error while loading this page. Our team has been notified, and you can try reloading or return to the gallery.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <button
          onClick={() => reset()}
          className="btn-primary inline-flex items-center gap-3 px-10 py-5 text-sm"
        >
          <RotateCcw className="w-4 h-4" /> TRY AGAIN
        </button>
        <Link
          href="/"
          className="btn-secondary inline-flex items-center gap-2 px-10 py-5 text-sm border-2"
        >
          <Home className="w-4 h-4" /> RETURN TO GALLERY
        </Link>
      </div>

      <div className="pt-12">
        <p className={`${cinzel.className} text-[9px] font-black tracking-[0.5em] text-gold/80 uppercase`}>
          RUHQALAM SPIRITUAL ART
        </p>
      </div>
    </div>
  );
}
