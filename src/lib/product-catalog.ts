/**
 * Public product catalog for the mobile Products experience.
 *
 * - `sketch` is always an official 805 pencil sketch from the quoting system
 *   (public/images/contract-illustrations). Sketches identify a product type;
 *   they never carry quote or customer data.
 * - `photos[].kind` records provenance and drives the badge customers see:
 *     "project"       a real 805 Shutters installation (portfolio-enhanced, video-posters)
 *     "illustration"  an AI-generated image of the product style
 *     "stock"         a licensed stock photo of the product style
 *   Only "project" photos may be presented as 805 work. When a real install is
 *   photographed, add it ahead of the illustration for that type.
 */
export type ProductPhotoKind = "project" | "illustration" | "stock";

export type ProductPhoto = {
  src: string;
  alt: string;
  caption: string;
  kind: ProductPhotoKind;
};

export type ProductType = {
  /** URL fragment on the category page, e.g. /shades/#roller-shades */
  id: string;
  /** Short selector label. */
  label: string;
  /** Full product name for headings and links. */
  name: string;
  sketch: string;
  summary: string;
  bestFor: string[];
  photos: ProductPhoto[];
};

export type ProductCategory = {
  id: string;
  label: string;
  href: string;
  sketch: string;
  tagline: string;
  types: ProductType[];
};

export const productPhotoKindLabels: Record<ProductPhotoKind, string> = {
  project: "805 project",
  illustration: "Illustration",
  stock: "Example photo"
};

export const productCategories: ProductCategory[] = [
  {
    "id": "shutters",
    "label": "Shutters",
    "href": "/shutters/",
    "sketch": "/images/contract-illustrations/c-v1/shutters.webp",
    "tagline": "Pick a shutter style to see it installed.",
    "types": [
      {
        "id": "plantation-shutters",
        "label": "Plantation",
        "name": "Plantation shutters",
        "sketch": "/images/contract-illustrations/c-v1/shutters.webp",
        "summary": "Hinged louvered panels framed to the window. The classic built-in look.",
        "bestFor": [
          "Living rooms",
          "Bedrooms",
          "Bay windows"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/plantation-shutters-dining-room-natural.jpg",
            "alt": "White plantation shutters installed in a Ventura County dining room",
            "caption": "Dining Room Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/bay-window-plantation-shutters-front-natural.jpg",
            "alt": "White plantation shutters installed across a Ventura County bay window",
            "caption": "Bay Window Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/bedroom-plantation-shutters-single-window-natural.jpg",
            "alt": "White plantation shutters installed on a Ventura County bedroom window",
            "caption": "Bedroom Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/recent-dining-room-plantation-shutters-card.jpg",
            "alt": "White plantation shutters installed in a Ventura County dining room",
            "caption": "Dining room shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/dark-wood-plantation-shutters-reading-room-natural.jpg",
            "alt": "Dark wood plantation shutters in a Ventura County reading room",
            "caption": "Dark Wood Reading Room Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/bedroom-plantation-shutters-after-front-natural.jpg",
            "alt": "After view of white plantation shutters on a Ventura County bedroom window",
            "caption": "Bedroom Plantation Shutters After",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-two-story-living-room-shutters-natural.jpg",
            "alt": "Two-story living room windows fitted with custom plantation shutters",
            "caption": "Two-Story Living Room Shutters",
            "kind": "project"
          }
        ]
      },
      {
        "id": "split-tilt-shutters",
        "label": "Split tilt",
        "name": "Split tilt shutters",
        "sketch": "/images/contract-illustrations/c-v1/shutter-center-split.webp",
        "summary": "Top and bottom louvers tilt separately: privacy below, daylight above.",
        "bestFor": [
          "Street-facing rooms",
          "Bedrooms",
          "Bathrooms"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/split-tilt-shutters-living-room-natural.jpg",
            "alt": "White split tilt plantation shutters installed across a Ventura County living room",
            "caption": "Split tilt in a living room",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/split-tilt-shutters-open-natural.jpg",
            "alt": "Custom split tilt plantation shutters with the upper louvers open for daylight",
            "caption": "Upper louvers open",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/split-tilt-shutters-light-control-natural.jpg",
            "alt": "Split tilt plantation shutters showing independent upper and lower louver control",
            "caption": "Independent light control",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/split-tilt-shutters-detail-natural.jpg",
            "alt": "Close view of white split tilt plantation shutters with independently controlled louvers",
            "caption": "Split tilt detail",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/recent-bedroom-plantation-shutters-card.jpg",
            "alt": "White plantation shutters installed on bedroom windows",
            "caption": "Top open, bottom closed",
            "kind": "project"
          }
        ]
      },
      {
        "id": "arched-shutters",
        "label": "Arches & shapes",
        "name": "Arched & specialty shape shutters",
        "sketch": "/images/contract-illustrations/catalog-v1/ys05.png",
        "summary": "Shutters templated to arches, angles, skylights, and other specialty openings.",
        "bestFor": [
          "Arched windows",
          "Angled tops",
          "Skylights"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/uploaded-stacked-arch-shutters-natural.jpg",
            "alt": "Stacked arched and rectangular shutters installed on tall living room windows",
            "caption": "Stacked Arch Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/arched-bedroom-plantation-shutters-room-natural.jpg",
            "alt": "White plantation shutters with an arched center bedroom window in Ventura County",
            "caption": "Arched Bedroom Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-single-arch-shutter-natural.jpg",
            "alt": "Single arched plantation shutter installed in a Ventura County home",
            "caption": "Single Arch Shutter",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/arched-plantation-shutters-living-room-natural.jpg",
            "alt": "Arched plantation shutters installed in a Ventura County living room",
            "caption": "Arched Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/recent-two-story-arch-plantation-shutters-card.jpg",
            "alt": "Arched and rectangular plantation shutters on two-story windows",
            "caption": "Two-story arch shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/skylight-plantation-shutters-open-natural.jpg",
            "alt": "Custom white plantation shutters installed over a Ventura County skylight with the louvers open",
            "caption": "Skylight Plantation Shutters",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/specialty-arch-window-shutters-natural.jpg",
            "alt": "Specialty arch window shutters custom fit in a Ventura County home",
            "caption": "Specialty Arch Shutters",
            "kind": "project"
          }
        ]
      },
      {
        "id": "bifold-shutters",
        "label": "Bifold doors",
        "name": "Bifold door shutters",
        "sketch": "/images/contract-illustrations/c-v1/shutter-bifold-180-v2.webp",
        "summary": "Panels fold to the side to clear a patio or sliding door.",
        "bestFor": [
          "Sliding doors",
          "Patio doors",
          "Wide openings"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/recent-patio-door-plantation-shutters-card.jpg",
            "alt": "Bifold plantation shutters folded open beside a Ventura County patio door",
            "caption": "Bifold shutters at a patio door",
            "kind": "project"
          },
          {
            "src": "/images/shutters-portfolio/door-bifold.jpg",
            "alt": "Illustration of bifold shutters folded beside a sliding door",
            "caption": "Bifold shutters",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "bypass-shutters",
        "label": "Bypass doors",
        "name": "Bypass door shutters",
        "sketch": "/images/contract-illustrations/c-v1/shutter-bypass.webp",
        "summary": "Panels slide past each other on a track. No swing room needed.",
        "bestFor": [
          "Sliding doors",
          "Closets",
          "Tight rooms"
        ],
        "photos": [
          {
            "src": "/images/shutters-portfolio/door-bypass.jpg",
            "alt": "Illustration of bypass shutters sliding across a patio door",
            "caption": "Bypass shutters",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "french-door-shutters",
        "label": "French doors",
        "name": "French door shutters",
        "sketch": "/images/contract-illustrations/french-door-v1/curved-cutout.webp",
        "summary": "Door-mounted panels with a cutout shaped around the handle.",
        "bestFor": [
          "French doors",
          "Entry doors",
          "Side lights"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/uploaded-shutter-panel-detail-natural.jpg",
            "alt": "Close detail of a custom shutter panel beside a door in a Ventura County home",
            "caption": "Handle cutout detail",
            "kind": "project"
          },
          {
            "src": "/images/shutters-portfolio/door-french.jpg",
            "alt": "Illustration of shutters mounted on French doors",
            "caption": "French door shutters",
            "kind": "illustration"
          }
        ]
      }
    ]
  },
  {
    "id": "shades",
    "label": "Shades",
    "href": "/shades/",
    "sketch": "/images/contract-illustrations/c-v1/roller-open-roll.webp",
    "tagline": "Tap a shade type to see how it looks.",
    "types": [
      {
        "id": "roller-shades",
        "label": "Roller & solar",
        "name": "Roller & solar shades",
        "sketch": "/images/contract-illustrations/c-v1/roller-open-roll.webp",
        "summary": "One clean panel of fabric that rolls up out of the way. Solar weaves keep the view.",
        "bestFor": [
          "Large windows",
          "Glare control",
          "Motorization"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/roller-shade-large-window-natural.jpg",
            "alt": "Roller shade covering a large Ventura County window",
            "caption": "Large Window Roller Shade",
            "kind": "project"
          },
          {
            "src": "/images/video-posters/recent-living-room-roller-shades.jpg",
            "alt": "Roller shades installed around a Ventura County living room",
            "caption": "Living room roller shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/recent-patterned-roller-shades-card.jpg",
            "alt": "Patterned roller shades installed in a Ventura County home",
            "caption": "Patterned roller shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/recent-solar-roller-shade-detail-card.jpg",
            "alt": "Solar roller shade filtering a patio view in a Ventura County home",
            "caption": "Solar roller shade",
            "kind": "project"
          },
          {
            "src": "/images/video-posters/recent-bedroom-roller-shades-patio-view.jpg",
            "alt": "Roller shades installed across a bedroom patio view",
            "caption": "Bedroom roller shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/fabric-roller-shade-valance-detail-natural.jpg",
            "alt": "Fabric roller shade with a matching valance installed over a Ventura County window",
            "caption": "Fabric Roller Shade Detail",
            "kind": "project"
          },
          {
            "src": "/images/video-posters/motorized-roller-shades-living-room-view.jpg",
            "alt": "Motorized roller shades in a Ventura County living room",
            "caption": "Motorized roller shades",
            "kind": "project"
          }
        ]
      },
      {
        "id": "honeycomb-shades",
        "label": "Honeycomb",
        "name": "Honeycomb shades",
        "sketch": "/images/contract-illustrations/c-v1/honeycomb.webp",
        "summary": "Pleated air pockets insulate the glass and soften the light.",
        "bestFor": [
          "Bedrooms",
          "Insulation",
          "Room darkening"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/uploaded-twin-cellular-shades-natural.jpg",
            "alt": "Twin cellular shades installed on side-by-side bedroom windows",
            "caption": "Twin Cellular Shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-corner-room-cellular-shades-natural.jpg",
            "alt": "Cellular shades installed across a corner room window grouping",
            "caption": "Corner Room Cellular Shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-bedroom-cellular-shades-natural.jpg",
            "alt": "Cellular shades installed on two bedroom windows beside a door",
            "caption": "Bedroom Cellular Shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-full-height-cellular-shades-natural.jpg",
            "alt": "Full-height cellular shades installed on corner room windows",
            "caption": "Full-Height Cellular Shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/uploaded-corner-cellular-shades-natural.jpg",
            "alt": "Cellular shades installed on two corner windows in a Ventura County home",
            "caption": "Corner Cellular Shades",
            "kind": "project"
          }
        ]
      },
      {
        "id": "top-down-bottom-up-shades",
        "label": "Top-down / bottom-up",
        "name": "Top-down / bottom-up shades",
        "sketch": "/images/contract-illustrations/c-v1/honeycomb-tdbu.webp",
        "summary": "Lower the top for daylight while the bottom stays private.",
        "bestFor": [
          "Bathrooms",
          "Street-facing rooms",
          "Bedrooms"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/top-down-bottom-up-shades-bedroom-front-natural.jpg",
            "alt": "Top-down bottom-up cellular shade balancing daylight and privacy in a Ventura County bedroom",
            "caption": "Bedroom, top lowered",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/top-down-bottom-up-shades-bathroom-wide-natural.jpg",
            "alt": "Top-down bottom-up cellular shades bringing privacy and daylight control to a Ventura County bathroom remodel",
            "caption": "Bathroom remodel",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/top-down-bottom-up-shades-office-pair-natural.jpg",
            "alt": "Paired top-down bottom-up cellular shades installed in a Ventura County home office",
            "caption": "Home office pair",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/top-down-bottom-up-shades-bedroom-angle-natural.jpg",
            "alt": "Top-down bottom-up cellular shade installed in a Ventura County bedroom remodel",
            "caption": "Bedroom remodel",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/top-down-bottom-up-shades-bathroom-detail-natural.jpg",
            "alt": "Top-down bottom-up cellular shades providing privacy in a Ventura County bathroom remodel",
            "caption": "Bathroom privacy",
            "kind": "project"
          }
        ]
      },
      {
        "id": "roman-shades",
        "label": "Roman",
        "name": "Roman shades",
        "sketch": "/images/contract-illustrations/c-v1/roman.webp",
        "summary": "Soft fabric folds that stack neatly when raised.",
        "bestFor": [
          "Kitchens",
          "Dining rooms",
          "Bedrooms"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/kitchen-roman-shade-lowered-natural.jpg",
            "alt": "Textured Roman shade lowered over a Ventura County kitchen sink window",
            "caption": "Kitchen Roman Shade Lowered",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/kitchen-roman-shade-raised-natural.jpg",
            "alt": "Textured Roman shade raised above a Ventura County kitchen sink window",
            "caption": "Kitchen Roman Shade Raised",
            "kind": "project"
          },
          {
            "src": "/images/homepage-flow/roman-shades.jpg",
            "alt": "Illustration of Roman shades in a bright living room",
            "caption": "Roman shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "woven-shades",
        "label": "Woven & natural",
        "name": "Woven & natural shades",
        "sketch": "/images/contract-illustrations/anatomy-v1/woven.webp",
        "summary": "Bamboo, grass, and reed weaves that add warmth and texture.",
        "bestFor": [
          "Breakfast rooms",
          "Coastal style",
          "Layering"
        ],
        "photos": [
          {
            "src": "/images/editorial-scroll/breakfast-room-woven-shades.jpg",
            "alt": "Illustration of woven wood shades in a breakfast room",
            "caption": "Woven shades",
            "kind": "illustration"
          },
          {
            "src": "/images/homepage-flow/bamboo-shades.jpg",
            "alt": "Illustration of bamboo shades in a living room",
            "caption": "Bamboo shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "sheer-shades",
        "label": "Sheer",
        "name": "Sheer shades",
        "sketch": "/images/contract-illustrations/c-v1/sheer.webp",
        "summary": "Fabric vanes float between two sheers for a soft, filtered view.",
        "bestFor": [
          "Living rooms",
          "View windows",
          "Soft light"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/sheer-shades.webp",
            "alt": "Illustration of sheer shades across living room windows",
            "caption": "Sheer shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "layered-shades",
        "label": "Layered / zebra",
        "name": "Layered (zebra) shades",
        "sketch": "/images/contract-illustrations/controls-v1/zebra.webp",
        "summary": "Alternating sheer and solid bands shift from open view to privacy.",
        "bestFor": [
          "Kitchens",
          "Living rooms",
          "Modern style"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/layered-kitchen-shades.webp",
            "alt": "Illustration of layered banded shades in a kitchen",
            "caption": "Layered shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "vertical-cellular-shades",
        "label": "Vertical cellular",
        "name": "Vertical cellular shades",
        "sketch": "/images/contract-illustrations/controls-v1/cell-left.webp",
        "summary": "Honeycomb fabric that slides sideways for patio and sliding doors.",
        "bestFor": [
          "Sliding doors",
          "Wide windows",
          "Insulation"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/vertical-cellular-shades.webp",
            "alt": "Illustration of a vertical cellular shade on a sliding door",
            "caption": "Vertical cellular shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "panel-track-shades",
        "label": "Panel track",
        "name": "Panel track shades",
        "sketch": "/images/contract-illustrations/controls-v1/panels-3.webp",
        "summary": "Wide fabric panels glide on a track and stack to one side.",
        "bestFor": [
          "Sliding doors",
          "Room dividers",
          "Large glass"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/panel-track-shades.webp",
            "alt": "Illustration of panel track shades on a wide patio door",
            "caption": "Panel track shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "skylight-shades",
        "label": "Skylight",
        "name": "Skylight shades",
        "sketch": "/images/contract-illustrations/cellular-v1/skylight.webp",
        "summary": "Side rails hold the shade flat against overhead glass.",
        "bestFor": [
          "Skylights",
          "Heat control",
          "Hard-to-reach glass"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/skylight-shades.webp",
            "alt": "Illustration of cellular shades fitted to skylights",
            "caption": "Skylight shades",
            "kind": "illustration"
          }
        ]
      }
    ]
  },
  {
    "id": "blinds",
    "label": "Blinds",
    "href": "/blinds/",
    "sketch": "/images/contract-illustrations/c-v1/faux-wood.webp",
    "tagline": "Tap a blind type to compare the look.",
    "types": [
      {
        "id": "faux-wood-blinds",
        "label": "Faux wood",
        "name": "Faux wood blinds",
        "sketch": "/images/contract-illustrations/c-v1/faux-wood.webp",
        "summary": "The wood look in a moisture-resistant slat. The practical everyday pick.",
        "bestFor": [
          "Kitchens",
          "Bathrooms",
          "Rentals"
        ],
        "photos": [
          {
            "src": "/images/commercial-mode/commercial-office-faux-wood-blinds.webp",
            "alt": "Illustration of white faux wood blinds across office windows",
            "caption": "Faux wood blinds",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "wood-blinds",
        "label": "Wood",
        "name": "Wood blinds",
        "sketch": "/images/contract-illustrations/c-v1/wood.webp",
        "summary": "Real hardwood slats, stained or painted, lighter than faux wood.",
        "bestFor": [
          "Offices",
          "Dens",
          "Wide windows"
        ],
        "photos": [
          {
            "src": "/images/805-portfolio-blinds-office.jpg",
            "alt": "Illustration of warm wood blinds in a home office",
            "caption": "Wood blinds",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "aluminum-blinds",
        "label": "Aluminum & mini",
        "name": "Aluminum & mini blinds",
        "sketch": "/images/contract-illustrations/c-v1/mini.webp",
        "summary": "Slim metal slats: light, durable, and budget friendly.",
        "bestFor": [
          "Garages",
          "Offices",
          "Rentals"
        ],
        "photos": [
          {
            "src": "/images/product-previews/aluminum-blinds-window.jpg",
            "alt": "White aluminum blinds on a window",
            "caption": "Aluminum blinds",
            "kind": "stock"
          },
          {
            "src": "/images/homepage-flow/mini-blinds.webp",
            "alt": "Illustration of mini blinds in a home office",
            "caption": "Mini blinds",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "vertical-blinds",
        "label": "Vertical",
        "name": "Vertical blinds",
        "sketch": "/images/contract-illustrations/c-v1/vertical.webp",
        "summary": "Vanes that draw to the side and rotate for light control.",
        "bestFor": [
          "Sliding doors",
          "Wide windows",
          "Rentals"
        ],
        "photos": [
          {
            "src": "/images/homepage-flow/vertical-blinds.webp",
            "alt": "Illustration of vertical blinds on a sliding patio door",
            "caption": "Vertical blinds",
            "kind": "illustration"
          },
          {
            "src": "/images/product-previews/vertical-blinds-sliding-door.jpg",
            "alt": "Vertical blinds across large dining room windows",
            "caption": "Vertical blinds",
            "kind": "stock"
          }
        ]
      }
    ]
  },
  {
    "id": "drapery",
    "label": "Drapery",
    "href": "/drapery/",
    "sketch": "/images/contract-illustrations/drapery-v1/pinch-pleat.webp",
    "tagline": "Choose a heading style. The top of the drape sets the look.",
    "types": [
      {
        "id": "ripplefold-drapery",
        "label": "Ripplefold",
        "name": "Ripplefold drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/ripplefold.webp",
        "summary": "Even S-shaped waves on a track. Clean and modern.",
        "bestFor": [
          "Sliding doors",
          "Modern rooms",
          "Motorization"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-ripplefold-closeup.jpg",
            "alt": "Illustration of a ripplefold drapery heading on a ceiling track",
            "caption": "Ripplefold heading",
            "kind": "illustration"
          },
          {
            "src": "/images/homepage-flow/drapery.jpg",
            "alt": "Illustration of full-length drapery in a living room",
            "caption": "Drapery in a living room",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "pinch-pleat-drapery",
        "label": "Pinch pleat",
        "name": "Pinch pleat drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/pinch-pleat.webp",
        "summary": "Tailored two-finger pleats on rings. The timeless choice.",
        "bestFor": [
          "Living rooms",
          "Dining rooms",
          "Layering"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-pinch-pleat-closeup.jpg",
            "alt": "Illustration of a pinch pleat drapery heading",
            "caption": "Pinch pleat heading",
            "kind": "illustration"
          },
          {
            "src": "/images/805-portfolio-drapery-living-room.jpg",
            "alt": "Illustration of soft drapery panels in a living room",
            "caption": "Drapery in a living room",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "french-pleat-drapery",
        "label": "French pleat",
        "name": "French pleat drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/french-pleat.webp",
        "summary": "Three-finger pleats for a fuller, traditional heading.",
        "bestFor": [
          "Formal rooms",
          "Tall windows",
          "Traditional style"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-french-pleat-closeup.jpg",
            "alt": "Illustration of a French pleat drapery heading",
            "caption": "French pleat heading",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "goblet-pleat-drapery",
        "label": "Goblet pleat",
        "name": "Goblet pleat drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/goblet-pleat.webp",
        "summary": "Rounded cup-shaped pleats for a formal statement.",
        "bestFor": [
          "Formal rooms",
          "Stationary panels",
          "High ceilings"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-goblet-pleat-closeup.jpg",
            "alt": "Illustration of a goblet pleat drapery heading",
            "caption": "Goblet pleat heading",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "grommet-drapery",
        "label": "Grommet",
        "name": "Grommet drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/grommet.webp",
        "summary": "Metal eyelets slide directly on the rod. Casual and easy.",
        "bestFor": [
          "Casual rooms",
          "Patio doors",
          "Easy operation"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-grommet-closeup.jpg",
            "alt": "Illustration of a grommet drapery heading",
            "caption": "Grommet heading",
            "kind": "illustration"
          },
          {
            "src": "/images/product-previews/grommet-drapery.jpg",
            "alt": "Grommet drapery panels beside a window",
            "caption": "Grommet drapery",
            "kind": "stock"
          }
        ]
      },
      {
        "id": "inverted-box-pleat-drapery",
        "label": "Inverted box pleat",
        "name": "Inverted box pleat drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/inverted-box-pleat.webp",
        "summary": "Flat, crisp pleats folded to the back for a tailored front.",
        "bestFor": [
          "Modern rooms",
          "Bedrooms",
          "Clean lines"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-inverted-box-pleat-closeup.jpg",
            "alt": "Illustration of an inverted box pleat drapery heading",
            "caption": "Inverted box pleat heading",
            "kind": "illustration"
          },
          {
            "src": "/images/product-previews/inverted-box-pleat-drapery.jpg",
            "alt": "Tailored drapery panels framing a bright window",
            "caption": "Tailored drapery",
            "kind": "stock"
          }
        ]
      },
      {
        "id": "rod-pocket-drapery",
        "label": "Rod pocket",
        "name": "Rod pocket drapery",
        "sketch": "/images/contract-illustrations/drapery-v1/rod-pocket.webp",
        "summary": "Fabric gathers on the rod for a soft, relaxed heading.",
        "bestFor": [
          "Stationary panels",
          "Sheers",
          "Cottage style"
        ],
        "photos": [
          {
            "src": "/images/product-previews/drapery-rod-pocket-closeup.jpg",
            "alt": "Illustration of a rod pocket drapery heading",
            "caption": "Rod pocket heading",
            "kind": "illustration"
          },
          {
            "src": "/images/product-previews/rod-pocket-drapery.jpg",
            "alt": "Rod pocket curtains gathered across a window",
            "caption": "Rod pocket curtains",
            "kind": "stock"
          }
        ]
      }
    ]
  },
  {
    "id": "exterior-shades",
    "label": "Exterior",
    "href": "/exterior-shades/",
    "sketch": "/images/contract-illustrations/anatomy-v1/screen.webp",
    "tagline": "Shade the patio before the sun reaches the glass.",
    "types": [
      {
        "id": "patio-shades",
        "label": "Patio shades",
        "name": "Exterior patio shades",
        "sketch": "/images/contract-illustrations/anatomy-v1/screen.webp",
        "summary": "Outdoor solar screens that drop between posts to cut heat and glare.",
        "bestFor": [
          "Patios",
          "Pergolas",
          "West-facing glass"
        ],
        "photos": [
          {
            "src": "/images/portfolio-enhanced/exterior-patio-shades-wide-natural.jpg",
            "alt": "Exterior patio shades installed across a Ventura County pergola for sun and glare control",
            "caption": "Pergola patio shades",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/exterior-patio-shades-pergola-natural.jpg",
            "alt": "Exterior shades lowering across a custom wood pergola patio in Ventura County",
            "caption": "Shades lowering",
            "kind": "project"
          },
          {
            "src": "/images/portfolio-enhanced/exterior-patio-shades-detail-natural.jpg",
            "alt": "Custom exterior shades installed beneath a Ventura County backyard pergola",
            "caption": "Under the pergola",
            "kind": "project"
          },
          {
            "src": "/images/editorial-scroll/ocean-terrace-exterior-shades.jpg",
            "alt": "Illustration of exterior shades on an ocean-view terrace",
            "caption": "Terrace shades",
            "kind": "illustration"
          }
        ]
      },
      {
        "id": "motorized-patio-shades",
        "label": "Motorized",
        "name": "Motorized patio shades",
        "sketch": "/images/contract-illustrations/c-v1/remote.webp",
        "summary": "Raise and lower wide exterior shades with a remote.",
        "bestFor": [
          "Wide openings",
          "Tall posts",
          "Daily use"
        ],
        "photos": [
          {
            "src": "/images/editorial-scroll/sunset-patio-exterior-shades.jpg",
            "alt": "Illustration of motorized exterior shades on a patio at sunset",
            "caption": "Motorized patio shades",
            "kind": "illustration"
          },
          {
            "src": "/images/video-posters/motorized-roller-shades-patio-view.jpg",
            "alt": "Motorized roller shade lowered over a patio view",
            "caption": "Motorized shade, patio view",
            "kind": "project"
          }
        ]
      }
    ]
  }
];

export function productCategoryForPath(path: string) {
  return productCategories.find((category) => category.href === path);
}

export function productTypeHref(category: ProductCategory, type: ProductType) {
  return `${category.href}#${type.id}`;
}
