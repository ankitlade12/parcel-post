import { context, requestExpandedMode } from '@devvit/web/client';
import { MATERIAL_BY_ID } from '../shared/catalog';

const openBtn = document.getElementById('open-btn') as HTMLButtonElement;
const subline = document.getElementById('subline') as HTMLParagraphElement;

openBtn.addEventListener('click', (e) => {
  void requestExpandedMode(e, 'game');
});

// Date flavor from postData — no fetch, the splash must render instantly. Guarded:
// outside the Devvit webview (local previews, screenshots) context is absent and the
// static scene must still stand on its own.
function init(): void {
  let data: { kind?: string; dayNumber?: number; materials?: string[] } | undefined;
  try {
    data = context.postData as typeof data;
  } catch {
    return;
  }
  if (!data?.materials?.length) return;
  const names = data.materials
    .map((id) => MATERIAL_BY_ID.get(id)?.name.toLowerCase())
    .filter((name): name is string => Boolean(name));
  const featured = names.slice(0, 2).join(' & ');
  if (data.kind === 'daily' && data.dayNumber) {
    subline.textContent = `Day ${data.dayNumber} on the street · today: ${featured}`;
  } else if (featured) {
    subline.textContent = `Crafted for a stranger · today: ${featured}`;
  }
}

init();
