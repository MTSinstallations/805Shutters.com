import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { splitEditorialHero } from "./editorial-hero";
import { mobileHomeHeroSlides, residentialHomeHeroSlides } from "./home-hero-slides";
import published from "../../content/wordpress/published.json";

describe("restored homepage photo stack", () => {
  it("replaces only the lead photo and preserves the live editorial copy and consultation section", () => {
    const hero = splitEditorialHero(published["/"].html)!;
    expect(hero).not.toBeNull();
    expect(hero.content).toContain("Keep the morning light");
    expect(hero.content).toContain("/book-consultation/");
    expect(hero.content).not.toContain("recent-two-story-arch-plantation-shutters-wide.jpg");
    expect(hero.remainder).toContain("Our showroom is your home.");
    expect(hero.remainder).not.toContain("Two windows, two approaches");
    expect(hero.remainder).not.toContain("Follow the bay");
    expect(hero.remainder).not.toContain("Soften the kitchen light");
  });
  it("leaves other editorial layouts alone", () => {
    expect(splitEditorialHero('<div class="collection"><figure><img src="project.jpg"></figure></div>')).toBeNull();
    expect(splitEditorialHero('<div class="hero"><h1>Without a photo</h1></div>')).toBeNull();
  });
  it("uses the existing desktop and portrait sets without restoring retired photos", () => {
    expect(residentialHomeHeroSlides.map(slide => slide.label)).toEqual(["Original Home Photo", "Layered Shades", "Shutters"]);
    expect(mobileHomeHeroSlides).toHaveLength(4);
    for (const slide of [...residentialHomeHeroSlides, ...mobileHomeHeroSlides]) {
      expect(existsSync(`public${slide.image}`), slide.image).toBe(true);
      expect(slide.image).not.toMatch(/room-darkening-honeycomb|style-contemporary-flat/);
    }
  });
});
