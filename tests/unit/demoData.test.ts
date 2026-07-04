import { describe, it, expect } from "vitest";
import { DEMO_GAMES } from "@/lib/demoData";

describe("Demo-Daten", () => {
  it("hat 10 Eintraege, davon 9 mit Bild und 1 ohne Bild", () => {
    expect(DEMO_GAMES).toHaveLength(10);
    const withImage = DEMO_GAMES.filter((g) => g.imageUrl !== null);
    const withoutImage = DEMO_GAMES.filter((g) => g.imageUrl === null);
    expect(withImage).toHaveLength(9);
    expect(withoutImage).toHaveLength(1);
    expect(withoutImage[0].name).toBe("Unannounced RPG");
  });

  it("verwendet ausschliesslich Steam-CDN-URLs", () => {
    for (const game of DEMO_GAMES) {
      if (game.imageUrl === null) continue;
      expect(game.imageUrl).toMatch(
        /^https:\/\/cdn\.akamai\.steamstatic\.com\/steam\/apps\/\d+\/header\.jpg$/
      );
      const forbiddenPlaceholder = ["via", "placeholder", "com"].join(".");
      expect(game.imageUrl).not.toContain(forbiddenPlaceholder);
      expect(game.imageUrl).not.toContain("/demo-games/");
      expect(game.imageUrl).not.toMatch(/^\//);
    }
  });

  it("stimmt App-ID mit URL ueberein", () => {
    for (const game of DEMO_GAMES) {
      if (game.imageUrl === null) continue;
      expect(game.imageUrl).toBe(
        `https://cdn.akamai.steamstatic.com/steam/apps/${game.appid}/header.jpg`
      );
    }
  });

  it("ordnet jedes Spiel exakt dem richtigen Steam-CDN-Bild zu", () => {
    const expected: Record<string, string> = {
      "Civilization VI":
        "https://cdn.akamai.steamstatic.com/steam/apps/289070/header.jpg",
      "Hollow Knight":
        "https://cdn.akamai.steamstatic.com/steam/apps/367520/header.jpg",
      "EA SPORTS FC 24":
        "https://cdn.akamai.steamstatic.com/steam/apps/2195250/header.jpg",
      "Apex Legends":
        "https://cdn.akamai.steamstatic.com/steam/apps/1172470/header.jpg",
      "Warframe":
        "https://cdn.akamai.steamstatic.com/steam/apps/230410/header.jpg",
      "Hades II":
        "https://cdn.akamai.steamstatic.com/steam/apps/1145350/header.jpg",
      "Elden Ring":
        "https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg",
      "It Takes Two":
        "https://cdn.akamai.steamstatic.com/steam/apps/1426210/header.jpg",
      "Portal 2":
        "https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg",
    };
    for (const [name, imageUrl] of Object.entries(expected)) {
      const game = DEMO_GAMES.find((g) => g.name === name);
      expect(game, `${name} muss in DEMO_GAMES existieren`).toBeDefined();
      expect(game!.imageUrl).toBe(imageUrl);
    }
  });
});
