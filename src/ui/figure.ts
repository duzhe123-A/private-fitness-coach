import type { AnimKind } from "../types.ts";

const FLOOR: AnimKind[] = ["pushup", "knee", "pike", "plank", "climber", "dip"];
const SUPINE: AnimKind[] = ["crunch", "legraise", "bridge", "superman", "twist"];

function standingFigure(anim: AnimKind): string {
  return `
    <svg class="fig-svg anim-${anim}" viewBox="0 0 160 180">
      <g class="figure">
        <circle class="head" cx="80" cy="28" r="12" />
        <rect class="torso" x="70" y="42" width="20" height="48" rx="10" />
        <rect class="arm l" x="52" y="46" width="12" height="42" rx="6" />
        <rect class="arm r" x="96" y="46" width="12" height="42" rx="6" />
        <rect class="leg l" x="66" y="88" width="12" height="52" rx="6" />
        <rect class="leg r" x="82" y="88" width="12" height="52" rx="6" />
      </g>
    </svg>
  `;
}

function floorFigure(anim: AnimKind): string {
  return `
    <svg class="fig-svg anim-${anim}" viewBox="0 0 200 140">
      <g class="figure">
        <rect class="leg l" x="18" y="58" width="58" height="12" rx="6" />
        <rect class="leg r" x="18" y="74" width="58" height="12" rx="6" />
        <rect class="torso" x="70" y="54" width="62" height="28" rx="14" />
        <rect class="arm l" x="118" y="78" width="12" height="36" rx="6" />
        <rect class="arm r" x="136" y="78" width="12" height="36" rx="6" />
        <circle class="head" cx="154" cy="62" r="13" />
      </g>
    </svg>
  `;
}

function supineFigure(anim: AnimKind): string {
  return `
    <svg class="fig-svg anim-${anim}" viewBox="0 0 200 140">
      <g class="figure">
        <circle class="head" cx="36" cy="78" r="13" />
        <rect class="torso" x="48" y="66" width="70" height="24" rx="12" />
        <rect class="arm l" x="58" y="42" width="12" height="30" rx="6" />
        <rect class="arm r" x="78" y="42" width="12" height="30" rx="6" />
        <rect class="leg l" x="112" y="62" width="58" height="12" rx="6" />
        <rect class="leg r" x="112" y="80" width="58" height="12" rx="6" />
      </g>
    </svg>
  `;
}

export function figureHtml(anim: AnimKind): string {
  const svg = FLOOR.includes(anim)
    ? floorFigure(anim)
    : SUPINE.includes(anim)
      ? supineFigure(anim)
      : standingFigure(anim);
  return `<div class="fig-wrap" aria-hidden="true">${svg}</div>`;
}
