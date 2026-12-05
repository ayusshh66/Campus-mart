
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../services/api';
import {
  resolveProductImageUrl,
  handleImageError,
} from '../../utils/imageUtils';
import { Calculator, Courier } from './PackageArt';

// ================================
// NAVIGATION ACTIONS
// ================================

export const actions = [
  ['Explore marketplace', '/buy'],
  ['Sell gear', '/sell'],
  ['Become a Campus Hero', '/campus-heroes'],
] as const;

export function Actions() {
  return (
    <div className="xp-actions">
      {actions.map(([name, to]) => (
        <Link key={to} to={to}>
          {name} <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </div>
  );
}

// ================================
// CAMPUS SCRAPBOOK
// ================================

export function Scrapbook({
  product,
}: {
  product?: Product;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="xp-scrap xp-panel">
      <h2>
        From the
        <br />
        <em>campus desk.</em>
      </h2>

      <div className="xp-papers">
        <figure className="xp-paper xp-photo">
          <img
            loading="lazy"
            src="/images/campuses/mait.jpg"
            alt="Administrative block at Maharaja Agrasen Institute of Technology"
          />

          <figcaption>MAIT, Rohini</figcaption>
        </figure>

        <button
          className="xp-paper xp-notebook"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <b>Lab notebook</b>

          <span className="xp-leaf">
            {open
              ? 'Bring your calculator. Check the keys and display before the next lab.'
              : 'Lift the page ↗'}
          </span>
        </button>

        <figure className="xp-paper xp-print">
          {product ? (
            <img
              src={resolveProductImageUrl(
                product.image_url,
                product.images
              )}
              onError={handleImageError}
              alt=""
            />
          ) : (
            <svg
              viewBox="-30 -9 130 150"
              aria-label="Illustrated scientific calculator"
            >
              <Calculator />
            </svg>
          )}

          <figcaption>
            {product
              ? product.name
              : 'Scientific calculator'}
          </figcaption>

          {product && (
            <small className="xp-price-slip">
              ₹{product.sell_price.toLocaleString('en-IN')}
            </small>
          )}
        </figure>

        <figure className="xp-paper xp-blueprint">
          <svg
            viewBox="0 0 230 110"
            role="img"
            aria-label="Engineering drawing of a stepped bracket"
          >
            <g
              stroke="#c6e6db"
              strokeWidth="1.6"
              fill="none"
            >
              <path d="m54 67 62-28 47 22-61 30Zm0 0V52l33-15V21l29-13 47 21v32m-47-53v31m-29-18 47 22 29-14m-29 14v16l-32 16v16m-48-39 48 23" />

              <path
                strokeDasharray="2 3"
                d="m36 76 72 33m4-4 69-35M40 58v20m130-17v19M27 67h17m127 0h16"
              />
            </g>
          </svg>

          <figcaption>
            Engineering graphics · isometric study
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

// ================================
// HAND-TO-HAND WORKFLOW
// ================================

const steps = [
  [
    'Pack it',
    'The seller prepares the item for collection.',
  ],
  [
    'Pick it up',
    'A Campus Hero collects the gear from the seller.',
  ],
  [
    'Inspect it',
    'The Hero checks the item’s physical condition.',
  ],
  [
    'Pass it on',
    'The Hero hands the gear to the buyer.',
  ],
  [
    'Confirm it',
    'The completed handover is recorded.',
  ],
] as const;

export function Workflow() {
  return (
    <section className="xp-work">
      <div className="xp-sticky">

        {/* Workflow heading and interactive rows */}

        <div className="xp-work-copy">
          <h2>
            Hand to
            <br />
            <em>hand.</em>
          </h2>

          <ol>
            {steps.map(([name, desc], i) => (
              <li
                key={name}
                data-workflow-preview={i}
                tabIndex={0}
              >
                <span>0{i + 1}</span>

                <div data-workflow-preview-copy>
                  <strong>{name}</strong>
                  <p>{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Existing scroll-driven inspection illustration.
            Preserve all animation classes. */}

        <svg
          className="xp-inspection"
          viewBox="0 0 260 280"
          role="img"
          aria-label="Packing, collection, inspection, delivery and confirmation"
        >
          <defs>
            <clipPath id="xp-sweep">
              <rect
                className="xp-wipe"
                width="260"
                height="280"
              />
            </clipPath>
          </defs>

          {/* Illustration background */}

          <rect
            x="6"
            y="6"
            width="248"
            height="268"
            rx="12"
            fill="#e8ecd4"
            stroke="#264632"
            strokeWidth="3"
          />

          {/* Floor lines */}

          <path
            d="M20 200h220m-220 8h220"
            stroke="#b3bc99"
          />

          {/* Seller */}

          <g className="xp-work-seller">
            <svg
              x="22"
              y="85"
              width="90"
              height="120"
            >
              <Courier receiver />
            </svg>
          </g>

          {/* Campus Hero */}

          <g className="xp-work-hero">
            <svg
              x="90"
              y="75"
              width="100"
              height="130"
            >
              <Courier carrying={false} />
            </svg>
          </g>

          {/* Buyer */}

          <g className="xp-work-buyer">
            <g transform="translate(417 0) scale(-1 1)">
              <svg
                x="171"
                y="98"
                width="75"
                height="100"
              >
                <Courier receiver />
              </svg>
            </g>
          </g>

          {/* Engineering package */}

          <g
            className="xp-work-package"
            stroke="#294132"
            strokeWidth="1.7"
          >
            <path
              d="m174 140 17 4 12-6-1 18-12 7-16-5Z"
              fill="#dfa86f"
            />

            <path
              d="m191 144-1 19m-10-22 5 1v5l-5-1Z"
              fill="#f0ce92"
            />
          </g>

          {/* Inspection magnifying glass */}

          <g
            className="xp-lens"
            fill="none"
            stroke="#197743"
            strokeWidth="6"
          >
            <circle
              cx="148"
              cy="142"
              r="25"
            />

            <path d="m165 162 24 24" />
          </g>

          {/* Handover confirmation reveal */}

          <g clipPath="url(#xp-sweep)">
            <rect
              x="30"
              y="218"
              width="200"
              height="34"
              rx="3"
              fill="#15492f"
            />

            <text
              x="130"
              y="240"
              textAnchor="middle"
              fill="#e0f2c2"
              fontSize="13"
              fontFamily="monospace"
            >
              ✓ HANDOVER CONFIRMED
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
}

// ================================
// PRODUCT SHOWCASE
// ================================

const categories = [
  'Scientific Calculators',
  'Books & Academic',
  'Tech & Electronics',
  'Drafters & Engineering Kits',
];

export function Showcase({
  products,
  loading,
}: {
  products: Product[];
  loading: boolean;
}) {
  return (
    <section className="xp-shop xp-panel">
      <h2>
        Gear for the
        <br />
        <em>next semester.</em>
      </h2>

      {loading ? (
        <p role="status">Opening the catalog…</p>
      ) : products.length ? (
        <div className="xp-shelf">
          {products.map((p) => (
            <Link
              className="xp-listing"
              key={p.id}
              to={'/buy/' + encodeURIComponent(p.id)}
            >
              <img
                loading="lazy"
                src={resolveProductImageUrl(
                  p.image_url,
                  p.images
                )}
                onError={handleImageError}
                alt=""
              />

              <span>
                ₹{p.sell_price.toLocaleString('en-IN')}
              </span>

              <strong>{p.name}</strong>

              <small>View item ↗</small>
            </Link>
          ))}
        </div>
      ) : (
        <>
          <p>Browse the catalog by category</p>

          <div className="xp-shelf">
            {categories.map((c) => (
              <Link
                className="xp-listing"
                key={c}
                to={
                  '/buy?category=' +
                  encodeURIComponent(c)
                }
              >
                {c} ↗
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
