import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { AlertCircle, Gem, LogIn } from 'lucide-react';
import { auth } from '../firebase';

interface AuthGateProps {
  error: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({ error: authError }) => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setSignInError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error('Google sign-in failed:', error);
      setSignInError('No se pudo iniciar sesión con Google. Intenta nuevamente.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const error = signInError || authError;

  return (
    <main className="min-h-screen bg-[#fbfbf9] flex items-center justify-center p-4">
      <section className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2d3d27] text-amber-200">
          <Gem className="h-7 w-7" />
        </div>
        <h1 className="font-display text-xl font-bold text-stone-900">STHEFY Jewels</h1>
        <p className="mt-2 text-sm text-stone-500">
          Inicia sesión con una cuenta autorizada para acceder al sistema.
        </p>
        {error && (
          <div role="alert" className="mt-5 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-left text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isSigningIn}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-3 text-sm font-semibold text-amber-100 transition-colors hover:bg-stone-800 disabled:cursor-wait disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" />
          {isSigningIn ? 'Conectando con Google...' : 'Continuar con Google'}
        </button>
      </section>
    </main>
  );
};
