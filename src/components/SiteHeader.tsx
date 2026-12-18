"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { commercialBrand } from "@/lib/commercial-mode-data";
import { commercialCategoryItems, residentialCategoryItems } from "@/lib/product-preview-data";
import { trackAsk805 } from "@/lib/client-tracking";
import { productCategories, productTypeHref } from "@/lib/product-catalog";
import { site } from "@/lib/site-data";
import { CommercialModeBadge, useCommercialMode } from "./CommercialModeProvider";
import { HeaderScrollState } from "./HeaderScrollState";
import { TrackedPhoneLink } from "./TrackedPhoneLink";

export function SiteHeader() {
  const pathname = usePathname();
  const { isCommercialMode, toggleCommercialMode } = useCommercialMode();
  const isHome = pathname === "/";
  const activeCategoryItems = isCommercialMode ? commercialCategoryItems : residentialCategoryItems;
  const brandName = isCommercialMode ? commercialBrand.name : site.name;
  const preloadedCategories = useRef(new Set<string>());
  const brandLabel = isCommercialMode ? commercialBrand.label : "SHUTTERS";
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever navigation lands on a new route.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // While the drawer is open, lock page scroll and allow Escape to close it.
  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.documentElement.classList.add("mobile-menu-open");
    window.addEventListener("keydown", handleKey);

    return () => {
      document.documentElement.classList.remove("mobile-menu-open");
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const showHeroPreview = (image?: string) => {
    if (!isHome || !image) {
      return;
    }

    window.dispatchEvent(new CustomEvent("805:hero-preview", { detail: { image } }));
  };

  const clearHeroPreview = () => {
    if (isHome) {
      window.dispatchEvent(new CustomEvent("805:hero-preview-clear"));
    }
  };

  // Warm the browser cache for a category's preview photos as soon as the
  // visitor reaches its nav item, so the first hero preview doesn't pop in.
  const preloadCategoryImages = (categoryLabel: string, products: { image?: string }[]) => {
    if (!isHome || preloadedCategories.current.has(categoryLabel)) {
      return;
    }

    preloadedCategories.current.add(categoryLabel);
    products.forEach((product) => {
      if (product.image) {
        const img = new Image();
        img.decoding = "async";
        img.src = product.image;
      }
    });
  };

  return (
    <>
      {!isCommercialMode ? (
        <Link className="financing-banner" href="/financing/">
          <span className="financing-banner-text">Ask about our in-house payment plan</span>
          <span className="financing-banner-cta">Learn more</span>
        </Link>
      ) : null}
      <header className="site-header-shell">
      <HeaderScrollState />
      <div className="site-masthead">
        <div className="mobile-header-tools mobile-header-tools--left" aria-label="Mobile navigation">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={(event) => {
              // The menu folds out directly under the button, wherever the header sits.
              const bottom = Math.round(event.currentTarget.getBoundingClientRect().bottom);
              document.documentElement.style.setProperty("--mobile-menu-top", `${Math.max(bottom, 40) + 6}px`);
              setMenuOpen(true);
            }}
          >
            <HamburgerIcon />
          </button>
        </div>
        <div className="masthead-contact-left">
          <div className="masthead-route-actions">
            <CommercialModeBadge />
            <CalendarRouteLink className="header-calendar-link--with-commercial" />
          </div>
          <div className="masthead-social-row">
            <Link
              className="masthead-link masthead-about-link"
              href="/about/"
            >
              About Us
            </Link>
            <Link
              className="masthead-link masthead-about-link"
              href="/blog/"
            >
              Blog
            </Link>
          </div>
        </div>
        <Link
          className={`brand ${isCommercialMode ? "brand--commercial" : "brand--exact"}${!isHome ? " brand--dark" : ""}`}
          href="/"
          aria-label={brandName}
        >
          <span className="brand-text-logo" aria-hidden="true">
            <span className="brand-text-logo-number">805</span>
            <span className="brand-text-logo-name">{brandLabel}</span>
          </span>
          {!isCommercialMode && (
            <img
              className="brand-logo brand-logo-exact"
              src="/brand/805-shutters-logo-crisp.svg"
              alt="805 Shutters"
              width={286}
              height={270}
            />
          )}
        </Link>
        <div className="mobile-header-tools mobile-header-tools--right" aria-label="Mobile contact actions">
          <TrackedPhoneLink ariaLabel="Call 805 Shutters" className="mobile-header-icon" location="mobile header">
            <PhoneIcon />
          </TrackedPhoneLink>
        </div>
        <div className="masthead-actions">
          <CalendarRouteLink className="header-calendar-link--phone-row" />
          <div className="phone-stack">
            <a className="masthead-link masthead-email" href={site.emailHref}>
              {site.email}
            </a>
            <TrackedPhoneLink className="header-phone" location="header">
              {site.phone}
            </TrackedPhoneLink>
            <span className="phone-note" aria-label="Contact 805 Shutters">
              <TrackedPhoneLink ariaLabel="Call 805 Shutters" location="header action">
                CALL
              </TrackedPhoneLink>{" "}
              <span aria-hidden="true">•</span>{" "}
              <a
                href={site.smsHref}
                aria-label="Text 805 Shutters"
                onClick={(event) => {
                  if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
                    trackAsk805("sms_open", "header");
                    return;
                  }
                  event.preventDefault();
                  window.dispatchEvent(new Event("805:open-text-request"));
                }}
              >
                TEXT
              </a>{" "}
              <span aria-hidden="true">•</span>{" "}
              <Link href="/contact/#email-805" aria-label="Email 805 Shutters">
                EMAIL
              </Link>
            </span>
          </div>
        </div>
      </div>

      <nav
        id="primary-categories"
        className="category-nav category-nav--portfolio"
        aria-label="Primary navigation"
        onMouseLeave={clearHeroPreview}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            clearHeroPreview();
          }
        }}
      >
        {activeCategoryItems.map((item, index) => (
          <Fragment key={`${item.label}-${item.href}`}>
            {index > 0 ? <span className="category-dot" aria-hidden="true">•</span> : null}
            <span
              className="category-nav-item"
              onMouseEnter={() => preloadCategoryImages(item.label, item.products)}
              onFocus={() => preloadCategoryImages(item.label, item.products)}
            >
              <Link href={item.href}>{item.label}</Link>
              {isHome ? (
                <span className="category-nav-products" aria-label={`${item.label} product types`}>
                  <span className="category-nav-product-list">
                    {item.products.map((product) => (
                      <Link
                        href={item.href}
                        className="category-nav-product-button"
                        key={product.label}
                        onClick={clearHeroPreview}
                        onFocus={() => showHeroPreview(product.image)}
                        onMouseEnter={() => showHeroPreview(product.image)}
                        onPointerEnter={() => showHeroPreview(product.image)}
                      >
                        {product.label}
                      </Link>
                    ))}
                  </span>
                </span>
              ) : null}
            </span>
          </Fragment>
        ))}
      </nav>
      </header>

      <div className={`mobile-menu${menuOpen ? " is-open" : ""}`} id="mobile-menu">
        <button
          type="button"
          className="mobile-menu-backdrop"
          aria-label="Close menu"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
        />
        <div className="mobile-menu-panel" role="dialog" aria-modal="true" aria-label={`${brandName} menu`}>
          <div className="mobile-menu-head">
            <span className="mobile-menu-eyebrow">{brandName}</span>
            <button
              type="button"
              className="mobile-menu-close"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <CloseIcon />
            </button>
          </div>

          <Link className="mobile-menu-book" href="/book-consultation/" onClick={() => setMenuOpen(false)}>
            <CalendarIcon />
            <span>Book a Consultation</span>
          </Link>

          {isCommercialMode ? (
            <nav className="mobile-menu-nav" aria-label="Mobile products">
              {activeCategoryItems.map((item) => (
                <Link key={`menu-${item.href}`} href={item.href} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : (
            <nav className="mobile-menu-products" aria-label="Mobile products">
              {productCategories.map((category) => (
                <details key={category.id} name="mobile-menu-products" open={pathname === category.href}>
                  <summary>
                    <img src={category.sketch} alt="" width={40} height={40} loading="lazy" />
                    {category.label}
                  </summary>
                  <div className="mobile-menu-products__types">
                    {category.types.map((type) => (
                      <Link
                        key={type.id}
                        href={productTypeHref(category, type)}
                        onClick={() => {
                          setMenuOpen(false);
                          window.dispatchEvent(new CustomEvent("805:product-type", { detail: type.id }));
                        }}
                      >
                        <img src={type.sketch} alt="" width={34} height={34} loading="lazy" />
                        {type.label}
                      </Link>
                    ))}
                    <Link className="mobile-menu-products__all" href={category.href} onClick={() => setMenuOpen(false)}>
                      All {category.label === "Exterior" ? "exterior shades" : category.label.toLowerCase()}
                    </Link>
                  </div>
                </details>
              ))}
            </nav>
          )}
          <nav className="mobile-menu-nav" aria-label="More information">
            {!isCommercialMode ? (
              <Link href="/financing/" onClick={() => setMenuOpen(false)}>
                Financing
              </Link>
            ) : null}
            <Link href="/reviews/" onClick={() => setMenuOpen(false)}>
              Reviews
            </Link>
            {isCommercialMode && (
              <Link href="/gallery/" onClick={() => setMenuOpen(false)}>
                Gallery
              </Link>
            )}
            <Link href="/about/" onClick={() => setMenuOpen(false)}>
              About
            </Link>
            <Link href="/blog/" onClick={() => setMenuOpen(false)}>
              Blog
            </Link>
            <Link href="/faq/" onClick={() => setMenuOpen(false)}>
              FAQ
            </Link>
            {isCommercialMode && (
              <Link href="/contact/" onClick={() => setMenuOpen(false)}>
                Contact
              </Link>
            )}
            <Link href={site.officialPath} onClick={() => setMenuOpen(false)}>
              Official Contact
            </Link>
          </nav>

          <div className="mobile-menu-foot">
            <button
              type="button"
              className={`commercial-mode-badge mobile-menu-commercial${isCommercialMode ? " active" : ""}`}
              aria-pressed={isCommercialMode}
              onClick={toggleCommercialMode}
            >
              {isCommercialMode ? "Switch to residential" : "805 Commercial"}
            </button>
            <TrackedPhoneLink className="mobile-menu-phone" location="mobile menu">
              {site.phone}
            </TrackedPhoneLink>
            <a className="mobile-menu-email" href={site.emailHref}>
              {site.email}
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

function CalendarRouteLink({ className = "" }: { className?: string }) {
  return (
    <Link
      className={`header-calendar-link${className ? ` ${className}` : ""}`}
      href="/book-consultation/"
      aria-label="Book a free in-home consultation"
    >
      <CalendarIcon />
      <span>Calendar</span>
    </Link>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 2v4" />
      <path d="M17 2v4" />
      <path d="M4 9h16" />
      <path d="M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M8 13h3v3H8z" />
    </svg>
  );
}

function HamburgerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 6h18" />
      <path d="M3 12h18" />
      <path d="M3 18h18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M6 6l12 12" />
      <path d="M18 6l-12 12" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M10.7 5.2 7.4 7.8c-.8.6-1.1 1.8-.7 2.7 3 7.1 7.7 11.8 14.8 14.8.9.4 2.1.1 2.7-.7l2.6-3.3c.5-.7.4-1.7-.2-2.3l-3.4-3.1c-.6-.5-1.5-.6-2.1-.2l-2.5 1.5c-1.9-1-3.4-2.5-4.4-4.4l1.5-2.5c.4-.7.3-1.5-.2-2.1l-3.1-3.4c-.6-.6-1.6-.7-2.3-.2z" />
    </svg>
  );
}
