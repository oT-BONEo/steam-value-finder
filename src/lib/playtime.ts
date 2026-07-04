import type { SteamGame } from "@/types/steam";
import { hasCategory, CATEGORY_IDS } from "./categories";

type ArchetypeDef = {
  keywords: string[];
  baseHours: number;
};

const ARCHEYPES: ArchetypeDef[] = [
  {
    keywords: ["massively multiplayer", "mmo", "mmorpg"],
    baseHours: 120,
  },
  {
    keywords: ["strategy", "strategie", "management", "grand strategy", "4x"],
    baseHours: 75,
  },
  {
    keywords: ["survival", "crafting", "sandbox"],
    baseHours: 65,
  },
  {
    keywords: ["rpg", "jrpg", "action-rpg", "role-playing", "rollenspiel"],
    baseHours: 55,
  },
  {
    keywords: ["roguelike", "roguelite"],
    baseHours: 40,
  },
  {
    keywords: ["racing", "rennspiel", "sport"],
    baseHours: 38,
  },
  {
    keywords: ["shooter", "fps", "tps"],
    baseHours: 35,
  },
  {
    keywords: ["action", "kampagnenshooter"],
    baseHours: 26,
  },
  {
    keywords: ["adventure", "exploration"],
    baseHours: 24,
  },
  {
    keywords: ["puzzle", "escape"],
    baseHours: 18,
  },
  {
    keywords: ["horror", "survival horror"],
    baseHours: 16,
  },
  {
    keywords: ["casual", "party"],
    baseHours: 14,
  },
  {
    keywords: ["visual novel", "walking simulator", "short", "narrative"],
    baseHours: 12,
  },
];

const DEFAULT_BASE_HOURS = 24;
const MAX_POSITIVE_BONUS = 0.60;
const MAX_NEGATIVE_MALUS = -0.35;

function matchArchetype(genres: { description: string }[]): ArchetypeDef | null {
  let best: ArchetypeDef | null = null;

  for (const archetype of ARCHEYPES) {
    for (const genre of genres) {
      const desc = genre.description.toLowerCase();
      for (const keyword of archetype.keywords) {
        if (desc.includes(keyword.toLowerCase())) {
          if (!best || archetype.baseHours > best.baseHours) {
            best = archetype;
          }
        }
      }
    }
  }

  return best;
}

function calculateModifiers(game: SteamGame): number {
  let modifier = 0;
  const genres = game.genres.map((g) => g.description.toLowerCase());
  const cats = game.categories;

  // Online-Koop
  if (hasCategory(cats, CATEGORY_IDS.ONLINE_COOP)) {
    modifier += 0.15;
  }

  // PvP oder kompetitiver Multiplayer
  if (hasCategory(cats, CATEGORY_IDS.PVP) || hasCategory(cats, CATEGORY_IDS.ONLINE_PVP)) {
    modifier += 0.20;
  }

  // Workshop/UGC
  if (genres.some((g) => g.includes("workshop") || g.includes("ugc"))) {
    modifier += 0.20;
  }

  // Open World
  if (genres.some((g) => g.includes("open world"))) {
    modifier += 0.15;
  }

  // Basebuilding/Crafting
  if (genres.some((g) => g.includes("base building") || g.includes("crafting"))) {
    modifier += 0.20;
  }

  // Roguelite (Modifikator, NICHT Archetyp)
  if (genres.some((g) => g.includes("roguelite"))) {
    modifier += 0.15;
  }

  // linear
  if (genres.some((g) => g.includes("linear"))) {
    modifier -= 0.10;
  }

  // Review-Qualitaetsmalus
  const rp = game.reviewPercent;
  if (rp !== null) {
    if (rp >= 90 && game.reviewCount !== null && game.reviewCount >= 1000) {
      modifier += 0.10;
    }
    if (rp >= 70 && rp < 80) {
      modifier -= 0.10;
    } else if (rp >= 60 && rp < 70) {
      modifier -= 0.20;
    } else if (rp < 60 && rp > 0) {
      modifier -= 0.30;
    }
  }

  // Begrenzen
  if (modifier > MAX_POSITIVE_BONUS) {
    modifier = MAX_POSITIVE_BONUS;
  }
  if (modifier < MAX_NEGATIVE_MALUS) {
    modifier = MAX_NEGATIVE_MALUS;
  }

  return modifier;
}

export function estimateHours(game: SteamGame): number {
  const archetype = matchArchetype(game.genres);

  if (!archetype) {
    return DEFAULT_BASE_HOURS;
  }

  // Indie darf NIEMALS allein einen niedrigeren Wert erzwingen
  const isIndieOnly =
    game.genres.length === 1 &&
    game.genres[0].description.toLowerCase().includes("indie");

  if (isIndieOnly) {
    return DEFAULT_BASE_HOURS;
  }

  const baseHours = archetype.baseHours;
  const modifier = calculateModifiers(game);
  const estimated = baseHours * (1 + modifier);

  return Math.round(estimated);
}

export function estimateHoursRange(
  estimatedHours: number,
  categories: SteamGame["categories"]
): { min: number; max: number } {
  const min = Math.round(estimatedHours * 0.65);

  const isReplayable =
    categories.some((c) =>
      ([CATEGORY_IDS.ONLINE_COOP, CATEGORY_IDS.MULTI_PLAYER, CATEGORY_IDS.PVP] as number[]).includes(c.id)
    );

  const max = isReplayable
    ? Math.round(estimatedHours * 2.20)
    : Math.round(estimatedHours * 1.45);

  return { min, max };
}
