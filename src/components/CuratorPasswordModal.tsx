import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, X } from 'lucide-react';
import { verifyCuratorPassword } from '../lib/curatorAuth';

interface CuratorPasswordModalProps {
  open: boolean;
  onSuccess: () => void;
  onClose: () => void;
  actionDescription?: string;
}

export default function CuratorPasswordModal({
  open,
  onSuccess,
  onClose,
  actionDescription,
}: CuratorPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPassword('');
      setError(null);
      setShowPassword(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter the curator password.');
      return;
    }

    const valid = verifyCuratorPassword(password);
    if (valid) {
      setError(null);
      onSuccess();
      onClose();
    } else {
      setError('Incorrect password. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 10, 12, 0.85)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-white/15 bg-stone-950 text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-medium tracking-tight text-stone-50">
                Curator Access
              </h2>
              <p className="text-[11px] text-stone-400">
                Atelier 30 Exhibition Management
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close curator access modal"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-stone-300 leading-relaxed">
            {actionDescription ? (
              <span>{actionDescription}</span>
            ) : (
              <span>Enter the curator password to create, save, or delete 3D exhibition spaces.</span>
            )}
          </p>

          <div>
            <label
              htmlFor="curator-password-input"
              className="block text-xs font-medium text-stone-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="curator-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password"
                className="w-full rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2.5 pr-10 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/70 focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-stone-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Unlock Curator Access</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
