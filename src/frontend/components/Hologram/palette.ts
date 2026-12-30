import type { AssistantState } from '../../types.js';
import { COLOR_NAMES, PALETTES } from './config.js';
import type { ColorName, PaletteMixer } from './types.js';

export function createPalette(initialMode: AssistantState): PaletteMixer {
  let mode = initialMode;
  let voiceLevel = 1;
  const mix = structuredClone(PALETTES.speaking);
  const colors = {} as Record<ColorName, string>;

  function blend(amount: number) {
    const target = PALETTES[mode];
    for (const name of COLOR_NAMES) {
      mix[name] = mix[name].map((value, i) => value + (target[name][i] - value) * amount);
      colors[name] = mix[name].map(Math.round).join(',');
    }
    voiceLevel += (target.level - voiceLevel) * amount;
  }
  blend(1);

  return {
    colors,
    get voiceLevel() {
      return voiceLevel;
    },
    setMode(next) {
      if (!PALETTES[next]) throw new Error(`Modo desconocido: ${next}`);
      mode = next;
    },
    blend,
  };
}
