'use client';

import { useEffect, useState } from 'react';
import { Utensils, AlertTriangle, X } from 'lucide-react';
import { useAnatomyStore } from '@/store/useAnatomyStore';

/**
 * DigestiveAssetWarning
 *
 * The digestive pipeline ships as code-only — the actual GLBs
 * (`alimentary.glb`, `hepatobiliary.glb`, `pancreas.glb`) are produced
 * from Z-Anatomy's `VisceralSystem100.fbx` (which bundles the
 * digestive tract alongside the respiratory / urinary / genital
 * systems — there is no standalone Digestive FBX) via
 * `node tools/preprocess-digestive.mjs`. Until that's run the
 * `<DigestiveSystem />` component silently falls back to rendering
 * nothing (it HEAD-probes the URL and skips the GLTFLoader path so the
 * console stays quiet). That's clean — but it's also confusing for the
 * user who toggles "Digestive" on and sees no meshes appear.
 *
 * This banner closes that gap. While digestive is enabled, it
 * HEAD-probes the three regional GLBs once. If any are missing it
 * surfaces a discreet, dismissible bottom-left card explaining the
 * three commands to run (download → FBX2glTF → preprocess). The card
 * hides itself automatically once all three GLBs exist — so it
 * disappears the moment the user finishes the build and reloads.
 *
 * Note: if respiratory has already been built (so `visceral.glb`
 * exists in `tools/.cache/`), only step 3 is needed. Most users will
 * already have the cache.
 */

const URLS = [
  '/models/digestive/alimentary.glb',
  '/models/digestive/hepatobiliary.glb',
  '/models/digestive/pancreas.glb',
];

export default function DigestiveAssetWarning() {
  const digestiveEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'digestive')?.enabled ?? false,
  );
  const [missing, setMissing] = useState<string[] | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!digestiveEnabled) {
      setMissing(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const probes = await Promise.all(
        URLS.map(async (url) => {
          try {
            const r = await fetch(url, { method: 'HEAD' });
            return { url, ok: r.ok };
          } catch {
            return { url, ok: false };
          }
        }),
      );
      if (cancelled) return;
      const gone = probes.filter((p) => !p.ok).map((p) => p.url);
      setMissing(gone.length > 0 ? gone : []);
    })();
    return () => {
      cancelled = true;
    };
  }, [digestiveEnabled]);

  if (!digestiveEnabled || dismissed) return null;
  if (!missing || missing.length === 0) return null;

  return (
    <div className="absolute bottom-4 left-4 z-40 max-w-md pointer-events-auto">
      <div className="bg-[#1a2235]/95 backdrop-blur-sm border border-amber-500/40 rounded-lg shadow-xl p-3">
        <div className="flex items-start gap-2">
          <div className="flex-shrink-0 mt-0.5">
            <AlertTriangle size={16} className="text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <Utensils size={12} className="text-amber-300" />
              <p className="text-amber-200 text-xs font-semibold tracking-wide">
                Digestive assets not built
              </p>
            </div>
            <p className="text-gray-400 text-[11px] leading-relaxed">
              {missing.length} of {URLS.length} regional GLBs are missing from{' '}
              <code className="text-gray-300">/models/digestive/</code>.
              Z-Anatomy bundles the digestive tract inside its visceral
              FBX (same file as the respiratory tree), so we pull the
              source from there and route only the digestive groups out:
            </p>
            <pre className="mt-1.5 text-[10px] text-cyan-300 bg-[#0d1525] border border-[#1e293b] rounded px-2 py-1.5 overflow-x-auto leading-relaxed">
{`# 1. Download Z-Anatomy's visceral FBX (CC BY-SA 4.0)
#    — skip if you already built the respiratory system
curl -L -o VisceralSystem100.fbx \\
  https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx

# 2. Convert to glTF (skip if tools/.cache/visceral.glb exists)
FBX2glTF -i VisceralSystem100.fbx \\
  -o tools/.cache/visceral --binary

# 3. Extract & encode regional digestive GLBs
node tools/preprocess-digestive.mjs`}
            </pre>
            <p className="text-gray-600 text-[10px] mt-1.5 italic">
              The system will appear automatically once the GLBs exist.
            </p>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="flex-shrink-0 -mt-0.5 -mr-0.5 p-1 text-gray-500 hover:text-gray-300 hover:bg-[#2a3a50] rounded transition-colors"
            title="Dismiss"
          >
            <X size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
