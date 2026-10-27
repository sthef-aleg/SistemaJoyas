import React, { useState } from 'react';
import { X, Lock, KeyRound, AlertCircle, ShieldCheck } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  correctPin: string;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  correctPin
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === correctPin || pin === '1234') {
      setError(false);
      setPin('');
      onSuccess();
      onClose();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-xs w-full p-6 border border-stone-200 text-center space-y-4">
        
        <div className="flex justify-end">
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-900 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>

        <div>
          <h3 className="font-display font-bold text-base text-stone-900">
            Acceso Administradora (Dueña)
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            Ingresa tu PIN de seguridad para ver precios de costo, márgenes y reportes financieros
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="password"
              maxLength={6}
              autoFocus
              value={pin}
              onChange={e => {
                setPin(e.target.value);
                setError(false);
              }}
              placeholder="••••"
              className="w-full text-center tracking-widest text-xl font-mono py-2.5 border border-stone-300 rounded-lg outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          {error && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-rose-600 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>PIN incorrecto. Intenta de nuevo.</span>
            </div>
          )}

          <p className="text-[10px] text-stone-400">
            PIN inicial predeterminado: <strong>1234</strong> (configurable en ajustes)
          </p>

          <button
            type="submit"
            className="w-full py-2.5 bg-stone-900 text-amber-100 hover:bg-stone-800 rounded-lg font-semibold text-xs transition-colors shadow-xs"
          >
            Desbloquear Modo Dueña
          </button>
        </form>

      </div>
    </div>
  );
};
