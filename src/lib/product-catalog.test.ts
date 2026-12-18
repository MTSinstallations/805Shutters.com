import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { marketingImage } from "./marketing-image";
import { productCategories, productCategoryForPath, productTypeHref } from "./product-catalog";
import { allPages } from "./site-data";

const types = productCategories.flatMap((category) => category.types.map((type) => ({ category, type })));
const photos = types.flatMap(({ type }) => type.photos.map((photo) => ({ type, photo })));
const publicFile = (src: string) => join(process.cwd(), "public", src);

describe("public product catalog", () => {
  it("maps every category to an existing public page", () => {
    const paths = new Set(allPages.map((page) => page.path));
    for (const category of productCategories) {
      expect(paths.has(category.href), category.href).toBe(true);
      expect(productCategoryForPath(category.href)).toBe(category);
    }
    expect(productCategoryForPath("/about/")).toBeUndefined();
  });

  it("gives every type a unique deep link", () => {
    const ids = types.map(({ type }) => type.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { category, type } of types) {
      expect(type.id).toMatch(/^[a-z0-9-]+$/);
      expect(productTypeHref(category, type)).toBe(`${category.href}#${type.id}`);
    }
  });

  it("selects every type with an official 805 pencil sketch", () => {
    for (const { type } of types) {
      expect(type.sketch, type.id).toMatch(/^\/images\/contract-illustrations\//);
      expect(existsSync(publicFile(type.sketch)), type.sketch).toBe(true);
    }
    for (const category of productCategories) {
      expect(category.types.map((type) => type.sketch)).toContain(category.sketch);
    }
  });

  it("shows at least one photo per type, each with dimensions for layout", () => {
    for (const { type } of types) expect(type.photos.length, type.id).toBeGreaterThan(0);
    for (const { photo } of photos) {
      expect(existsSync(publicFile(photo.src)), photo.src).toBe(true);
      expect(marketingImage(photo.src), `${photo.src} missing from marketing-images.json`).not.toBeNull();
      expect(photo.alt.length).toBeGreaterThan(10);
    }
  });

  it("labels only real installation photos as 805 projects", () => {
    const realInstallFolders = /^\/images\/(portfolio-enhanced|video-posters)\//;
    const stockFiles = new Set(
      (JSON.parse(readFileSync(publicFile("/images/product-previews/manifest.json"), "utf8")) as { file: string; source: string }[])
        .filter((entry) => entry.source === "Unsplash")
        .map((entry) => `/images/product-previews/${entry.file}`)
    );
    for (const { photo } of photos) {
      if (photo.kind === "project") expect(photo.src, photo.src).toMatch(realInstallFolders);
      else expect(photo.src, photo.src).not.toMatch(realInstallFolders);
      expect(photo.kind === "stock", photo.src).toBe(stockFiles.has(photo.src));
      if (photo.kind === "illustration") expect(photo.alt, photo.src).toMatch(/^Illustration of /);
    }
  });

  it("keeps copy short and free of customer or quote data", () => {
    for (const { type } of types) {
      expect(type.summary.length, type.id).toBeLessThanOrEqual(110);
      expect(type.bestFor.length, type.id).toBe(3);
      expect(JSON.stringify(type)).not.toMatch(/\$|quote|price|customer|\b\d{3}[-.]\d{4}\b/i);
    }
  });
});
