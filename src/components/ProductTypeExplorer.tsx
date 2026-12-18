"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { MarketingImage } from "./MarketingImage";
import {
  productCategories,
  productPhotoKindLabels,
  type ProductCategory
} from "@/lib/product-catalog";
import "./ProductTypeExplorer.css";

/**
 * Mobile Products experience. Everything in this file is hidden above the
 * mobile breakpoint by ProductTypeExplorer.css, so desktop pages are unchanged.
 */

export const PRODUCT_TYPE_EVENT = "805:product-type";

/** Category tabs: Shutters / Shades / Blinds / Drapery / Exterior. */
export function ProductCategoryTabs({ activeHref }: { activeHref: string }) {
  return (
    <nav className="product-tabs" aria-label="Product categories">
      {productCategories.map((category) => (
        <Link
          key={category.id}
          href={category.href}
          className="product-tabs__link"
          aria-current={category.href === activeHref ? "page" : undefined}
        >
          {category.label}
        </Link>
      ))}
    </nav>
  );
}

/** Mobile home: one short statement between the photo and the product cards. */
export function MobileShowroomNote() {
  return (
    <section className="showroom-note" aria-labelledby="showroom-note-heading">
      <h2 id="showroom-note-heading">Our showroom is your home.</h2>
      <p>
        We bring the samples to you, so you see every option in your own light. No storefront for us means lower
        prices for you.
      </p>
    </section>
  );
}

/** Pencil-sketch category cards for the mobile home page. */
export function ProductCategoryGrid() {
  return (
    <section className="product-grid" aria-labelledby="product-grid-heading">
      <h2 id="product-grid-heading">Shop by product</h2>
      <div className="product-grid__cards">
        {productCategories.map((category) => (
          <Link key={category.id} href={category.href} className="product-grid__card">
            <span className="product-grid__sketch">
              <MarketingImage src={category.sketch} alt="" sizes="120px" loading="lazy" />
            </span>
            <strong>{category.label}</strong>
            <small>{category.types.length} types</small>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ProductTypeExplorer({ category }: { category: ProductCategory }) {
  const [activeId, setActiveId] = useState(category.types[0].id);
  const [compactVisible, setCompactVisible] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);

  // Deep links such as /shades/#roman-shades open that type.
  useEffect(() => {
    const open = (id: string) => {
      if (!category.types.some((type) => type.id === id)) return;
      setActiveId(id);
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: "start" }));
    };
    const applyHash = () => open(decodeURIComponent(window.location.hash.slice(1)));
    // The menu announces same-page picks, which do not fire hashchange.
    const onMenuPick = (event: Event) => open((event as CustomEvent<string>).detail);
    applyHash();
    window.addEventListener("hashchange", applyHash);
    window.addEventListener(PRODUCT_TYPE_EVENT, onMenuPick);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      window.removeEventListener(PRODUCT_TYPE_EVENT, onMenuPick);
    };
  }, [category]);

  // Show the slim label bar only while the sketch strip is scrolled away and
  // the type panel is still on screen, so it never covers other sections.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const strip = stripRef.current?.getBoundingClientRect();
      const panels = panelsRef.current?.getBoundingClientRect();
      if (!strip || !panels || strip.width === 0) return setCompactVisible(false);
      setCompactVisible(strip.bottom < 40 && panels.bottom > 200);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Keep the selected pill visible inside the slim scrolling bar.
  useEffect(() => {
    rootRef.current?.querySelectorAll<HTMLElement>('.product-explorer__pill[aria-selected="true"]').forEach((chip) => {
      const scroller = chip.parentElement;
      if (!scroller) return;
      const target = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
      scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    });
  }, [activeId]);

  const select = useCallback((id: string) => {
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
    // Bring the chosen type's photos into view below the sketch boxes.
    requestAnimationFrame(() => panelsRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, []);

  const selector = (compact: boolean): ReactNode =>
    category.types.map((type) => (
      <button
        key={type.id}
        type="button"
        role="tab"
        id={compact ? undefined : `tab-${type.id}`}
        aria-selected={type.id === activeId}
        aria-controls={`panel-${type.id}`}
        tabIndex={compact && !compactVisible ? -1 : 0}
        className={compact ? "product-explorer__pill" : "product-explorer__sketch"}
        onClick={() => select(type.id)}
      >
        {compact ? null : (
          <span className="product-explorer__sketch-art">
            <MarketingImage src={type.sketch} alt="" sizes="45vw" loading="eager" />
          </span>
        )}
        <span>{type.label}</span>
      </button>
    ));

  return (
    <section className="product-explorer" ref={rootRef} aria-label={`${category.label} types`}>
      <div className={`product-explorer__sticky${compactVisible ? " is-visible" : ""}`} aria-hidden={!compactVisible}>
        <div className="product-explorer__pills" role="tablist" aria-label={`${category.label} types`}>
          {selector(true)}
        </div>
      </div>

      <div className="product-explorer__strip" ref={stripRef} role="tablist" aria-label={`Choose a ${category.label.toLowerCase()} type`}>
        {selector(false)}
      </div>

      <div className="product-explorer__panels" ref={panelsRef}>
        {category.types.map((type) => {
          return (
            <article
              key={type.id}
              id={`panel-${type.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${type.id}`}
              className="product-explorer__panel"
              hidden={type.id !== activeId}
            >
              <h2 className="product-explorer__panel-title">{type.name}</h2>
              <div className="product-explorer__photos" aria-label={`${type.name} photos`}>
                {type.photos.map((photo, index) => (
                  <figure key={photo.src} className={`product-photo product-photo--${photo.kind}`}>
                    <MarketingImage
                      src={photo.src}
                      alt={photo.alt}
                      sizes="85vw"
                      // Hidden types stay lazy; the open type loads its first photos at once.
                      loading={type.id === activeId && index < 2 ? "eager" : "lazy"}
                    />
                    <figcaption>
                      <span className="product-photo__badge">{productPhotoKindLabels[photo.kind]}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Long-form page copy stays in the document for desktop and for search; the
 * mobile stylesheet hides it so product pages are sketches and photos only.
 */
export function MobileCollapse({ children }: { label: string; children: ReactNode }) {
  return <div className="mobile-collapse">{children}</div>;
}
