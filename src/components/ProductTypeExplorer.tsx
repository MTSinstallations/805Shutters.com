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
  const activeIndex = Math.max(0, category.types.findIndex((type) => type.id === activeId));
  const nextType = category.types[(activeIndex + 1) % category.types.length];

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

  // Keep the selected chip visible inside both horizontal selectors.
  useEffect(() => {
    rootRef.current?.querySelectorAll<HTMLElement>('[aria-selected="true"]').forEach((chip) => {
      const scroller = chip.parentElement;
      if (!scroller) return;
      const target = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
      scroller.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    });
  }, [activeId]);

  const select = useCallback((id: string, fromCompactBar = false) => {
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
    if (fromCompactBar) {
      // The visitor is below the sketches: bring the new type's photos to the top.
      requestAnimationFrame(() => panelsRef.current?.scrollIntoView({ block: "start" }));
    }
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
        onClick={() => select(type.id, compact)}
      >
        {compact ? null : (
          <span className="product-explorer__sketch-art">
            <MarketingImage src={type.sketch} alt="" sizes="96px" loading="eager" />
          </span>
        )}
        <span>{type.label}</span>
      </button>
    ));

  return (
    <section className="product-explorer" ref={rootRef} aria-label={`${category.label} types`}>
      <p className="product-explorer__tagline">{category.tagline}</p>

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
          const hasNonProjectPhoto = type.photos.some((photo) => photo.kind !== "project");
          return (
            <article
              key={type.id}
              id={`panel-${type.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${type.id}`}
              className="product-explorer__panel"
              hidden={type.id !== activeId}
            >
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
                      <span className="product-photo__caption">{photo.caption}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
              {hasNonProjectPhoto ? (
                <p className="product-explorer__provenance">
                  Only photos marked “805 project” are our installations. Illustrations and example photos show the style.
                </p>
              ) : null}

              <div className="product-explorer__copy">
                <h2>{type.name}</h2>
                <p>{type.summary}</p>
                <ul className="product-explorer__fit" aria-label="Best for">
                  {type.bestFor.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="product-explorer__actions">
                  <Link className="button primary" href="/book-consultation/">
                    Book a free consultation
                  </Link>
                  {category.types.length > 1 ? (
                    <button type="button" className="product-explorer__next" onClick={() => select(nextType.id, true)}>
                      Next: {nextType.label} <span aria-hidden="true">→</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Long-form page copy stays in the document for desktop and for search, and
 * folds behind one button on mobile so photos come first.
 */
export function MobileCollapse({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`mobile-collapse${open ? " is-open" : ""}`}>
      <button type="button" className="mobile-collapse__toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>{label}</span>
        <span aria-hidden="true">{open ? "–" : "+"}</span>
      </button>
      <div className="mobile-collapse__body">{children}</div>
    </div>
  );
}
