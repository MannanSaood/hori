import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';

const ProductCard = ({ product }) => {
  const { id, name, heroImage, gallery, overview, categoryId, categoryLabel } = product;
  const productPath = `/${categoryId}/${id}`;
  const categoryText = categoryLabel ?? categoryId.replace('-', ' ');

  // Build image list and randomize start position
  const images = useMemo(() => {
    const list = Array.isArray(gallery) && gallery.length ? gallery : heroImage ? [heroImage] : [];
    // Shallow shuffle to avoid identical starts
    return [...list].sort(() => Math.random() - 0.5);
  }, [gallery, heroImage]);

  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!images.length) return;
    const randomIndex = Math.floor(Math.random() * images.length);
    setCurrent(randomIndex);
  }, [images]);

  const next = () => setCurrent((prev) => (prev + 1) % images.length);
  const prev = () => setCurrent((prev) => (prev === 0 ? images.length - 1 : prev - 1));

  return (
    <Link
      to={productPath}
      className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
    >
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
        <div className="relative bg-gray-50 h-56 sm:h-60">
          {images.length > 0 ? (
            <>
              <img
                src={images[current]}
                alt={name}
                className="h-full w-full object-contain bg-white"
                loading="lazy"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      prev();
                    }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-700 shadow hover:bg-white"
                    aria-label="Previous image"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      next();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-700 shadow hover:bg-white"
                    aria-label="Next image"
                  >
                    ›
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                    {images.map((_, idx) => (
                      <span
                        key={`dot-${id}-${idx}`}
                        className={`h-1.5 w-1.5 rounded-full transition ${
                          idx === current ? 'bg-white' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">
              Image coming soon
            </div>
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="px-5 pb-5 pt-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a]">{categoryText}</p>
          <h3 className="mt-2 text-lg font-semibold text-gray-900 min-h-[3rem]">
            {name}
          </h3>
          <p className="mt-2 text-sm text-gray-600 min-h-[3.5rem] line-clamp-2">
            {overview}
          </p>
          <span className="mt-4 inline-flex items-center text-sm font-medium text-[#136f6a]">
            View details <span aria-hidden className="ml-2">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
};

ProductCard.propTypes = {
  product: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    heroImage: PropTypes.string,
    overview: PropTypes.string,
    categoryId: PropTypes.string.isRequired,
    categoryLabel: PropTypes.string,
  }).isRequired,
};

export default ProductCard;