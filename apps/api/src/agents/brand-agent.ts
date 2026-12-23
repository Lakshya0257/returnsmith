import { generateText, Output } from 'ai';
import { z } from 'zod';
import type { Brand } from '@shared/types';
import { contrast, type BrandSignals } from '@/services/shopify.service';
import { model, providerOptions } from '@/agents/llm';

const brandSchema = z.object({
  name: z.string().describe('The brand name, without taglines'),
  logoUrl: z.string().nullable().describe('The candidate that is the brand logo, or null when none is (product photos and banners are not logos)'),
  color: z.string().describe('The brand accent used for buttons and links, as #rrggbb. It must be readable on a white page; a pale page or banner background is not the accent.'),
});

export const brandAgent = {
  async pick(signals: BrandSignals, fallback: Brand): Promise<Brand> {
    // The theme's own logo goes straight through; the agent only sees URL candidates.
    const { themeLogo, ...visible } = signals;
    try {
      const { output } = await generateText({
        model,
        providerOptions,
        instructions: 'Pick the visual identity of a Shopify store for its returns portal, from signals scraped from its homepage. Convert "r, g, b" triplets and rgb() to hex. Prefer theme colour variables over greys.',
        prompt: JSON.stringify(visible),
        output: Output.object({ schema: brandSchema }),
      });
      const picked = output.logoUrl && signals.logoCandidates.includes(output.logoUrl) ? output.logoUrl : null;
      return {
        ...fallback,
        name: output.name.trim() || fallback.name,
        // A logo the theme marks as its header logo beats any guess.
        logoUrl: themeLogo ?? picked,
        // Only a colour that stays readable on white can be the accent.
        color: /^#[0-9a-f]{6}$/i.test(output.color) && contrast(output.color.toLowerCase(), '#ffffff') >= 3 ? output.color : fallback.color,
      };
    } catch {
      return { ...fallback, logoUrl: themeLogo ?? fallback.logoUrl };
    }
  },
};
