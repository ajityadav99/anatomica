'use client';

import { useEffect, useState } from 'react';
import { Wind, AlertTriangle, X } from 'lucide-react';
import { useAnatomyStore } from '@/store/useAnatomyStore';

/**
 * RespiratoryAssetWarning
 *
 * The respiratory pipeline ships as code-only — the actual GLBs
 * (`upper.glb`, `lower.glb`, `lungs.glb`) are produced from
 * Z-Anatomy's `VisceralSystem100.fbx` (which bundles the respiratory
 * tree alongside the digestive / urinary / genital systems — there is
 * no standalone Respiratory FBX) via
 * `node tools/preprocess-respiratory.mjs`. Until that's run the
 * `<RespiratorySystem />` component silently falls back to rendering
 * nothing (it HEAD-probes the URL and skips the GLTFLoader path so the
 * console stays quiet). That's clean — but it's also confusing for the
 * user who toggles "Respiratory" on and sees no meshes appear.
 *
 * This banner closes that gap. While respiratory is enabled, it
 * HEAD-probes the three regional GLBs once. If any are missing it
 * surfaces a discreet, dismissible bottom-left card explaining the
 * three commands to run (download → FBX2glTF → preprocess). The card
 * hides itself automatically once all three GLBs exist — so it
 * disappears the moment the user finishes the build and reloads.
 */

const URLS = [
  '/models/respiratory/upper.glb',
  '/models/respiratory/lower.glb',
  '/models/respiratory/lungs.glb',
];

export default function RespiratoryAssetWarning() {
  const respiratoryEnabled = useAnatomyStore(
    (s) => s.systems.find((sys) => sys.id === 'respiratory')?.enabled ?? false,
  );
  const [missing, setMissing] = useState<string[] | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!respiratoryEnabled) {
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
  }, [respiratoryEnabled]);

  if (!respiratoryEnabled || dismissed) return null;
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
              <Wind size={12} className="text-amber-300" />
              <p className="text-amber-200 text-xs font-semibold tracking-wide">
                Respiratory assets not built
              </p>
            </div>
            <p className="text-gray-400 text-[11px] leading-relaxed">
              {missing.length} of {URLS.length} regional GLBs are missing from{' '}
              <code className="text-gray-300">/models/respiratory/</code>.
              Z-Anatomy bundles the respiratory tree inside its visceral
              FBX, so we pull the source from there and route only the
              respiratory groups out:
            </p>
            <pre className="mt-1.5 text-[10px] text-cyan-300 bg-[#0d1525] border border-[#1e293b] rounded px-2 py-1.5 overflow-x-auto leading-relaxed">
{`# 1. Download Z-Anatomy's visceral FBX (CC BY-SA 4.0)
curl -L -o VisceralSystem100.fbx \\
  https://raw.githubusercontent.com/LluisV/Z-Anatomy/PC-Version/Resources/Models/FBX/VisceralSystem100.fbx

# 2. Convert to glTF
FBX2glTF -i VisceralSystem100.fbx \\
  -o tools/.cache/visceral --binary

# 3. Extract & encode regional respiratory GLBs
node tools/preprocess-respiratory.mjs`}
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
