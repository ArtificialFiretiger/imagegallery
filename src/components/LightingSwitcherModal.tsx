import { Check, X } from 'lucide-react';
import type { LightingEnvironment, LightingId } from '../types/gallery';

interface LightingSwitcherModalProps {
  open: boolean;
  environments: LightingEnvironment[];
  activeId: LightingId;
  onSelect: (id: LightingId) => void;
  onClose: () => void;
}

export default function LightingSwitcherModal({
  open,
  environments,
  activeId,
  onSelect,
  onClose,
}: LightingSwitcherModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 10, 12, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border border-white/12 bg-stone-950 text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-50">
              Select Lighting Environment
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              10 architectural lighting moods · Applies immediately across all 10 gallery spaces
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lighting selector"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 10 Lighting Environment Cards Grid */}
        <div className="curatorial-scroll overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {environments.map((env) => {
            const isActive = env.id === activeId;
            return (
              <button
                key={env.id}
                type="button"
                onClick={() => {
                  onSelect(env.id);
                  onClose();
                }}
                className={`group text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-amber-400/70 bg-stone-900'
                    : 'border-white/10 bg-stone-900/50 hover:border-white/25 hover:bg-stone-900'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-stone-400">
                      <span className="font-mono tabular-nums text-amber-300/90">
                        {env.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{env.subtitle}</span>
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-medium text-stone-50 group-hover:text-amber-200 transition-colors">
                      {env.name}
                    </h3>
                  </div>

                  {/* Lighting Tone Swatches */}
                  <div className="flex items-center gap-1 shrink-0 pt-1">
                    {env.swatch.map((hex, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-sm border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-stone-400">
                  {env.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between text-xs">
                  <span className="text-stone-500 font-mono tabular-nums">
                    {env.isDarkMood ? 'Evening · Low Ambient' : 'Daylight · Balanced'}
                  </span>
                  {isActive ? (
                    <span className="flex items-center gap-1 font-medium text-amber-300 whitespace-nowrap">
                      <Check className="w-3.5 h-3.5" />
                      Active Lighting
                    </span>
                  ) : (
                    <span className="text-stone-300 group-hover:text-white transition-colors whitespace-nowrap">
                      Apply Lighting →
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
