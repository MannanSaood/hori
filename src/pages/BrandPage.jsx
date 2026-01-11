import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import useFirestoreCollection from '../hooks/useFirestoreCollection';
import { fallbackBrands, fallbackProducts } from '../data/fallbackCatalog';

const buildFallbackProducts = (brandId) =>
  fallbackProducts.filter((product) => product.brandId === brandId);

const BrandPage = () => {
  const { brand: brandId } = useParams();

  const {
    data: brands = fallbackBrands,
    loading: brandsLoading,
  } = useFirestoreCollection('brands', fallbackBrands, {
    orderBy: ['name', 'asc'],
  });

  const fallbackProductsForBrand = useMemo(
    () => buildFallbackProducts(brandId),
    [brandId],
  );

  const productsQuery = useMemo(
    () => ({
      where: ['brandId', '==', brandId],
      orderBy: ['name', 'asc'],
    }),
    [brandId],
  );

  const {
    data: productsFromDb = fallbackProductsForBrand,
    loading: productsLoading,
  } = useFirestoreCollection('products', fallbackProductsForBrand, productsQuery);

  const products = useMemo(
    () => (productsFromDb.length ? productsFromDb : fallbackProductsForBrand),
    [fallbackProductsForBrand, productsFromDb],
  );

  const brand = useMemo(
    () => brands.find((item) => item.id === brandId),
    [brands, brandId],
  );

  const [carouselIndex, setCarouselIndex] = useState(0);

  const carouselImages = useMemo(() => {
    const sourceProducts = products.length ? products : fallbackProductsForBrand;
    const images = sourceProducts.flatMap((product) => {
      if (Array.isArray(product.gallery) && product.gallery.length > 0) {
        return product.gallery;
      }
      return product.heroImage ? [product.heroImage] : [];
    });
    return images.slice(0, 12);
  }, [fallbackProductsForBrand, products]);

  const goNext = () => {
    setCarouselIndex((prev) => (prev === carouselImages.length - 1 ? 0 : prev + 1));
  };

  const goPrevious = () => {
    setCarouselIndex((prev) => (prev === 0 ? carouselImages.length - 1 : prev - 1));
  };
  const isLoading = (brandsLoading && !brands.length) || (productsLoading && !productsFromDb.length);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-10">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-24 rounded-full bg-gray-200" />
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gray-100" />
            <div className="space-y-2">
              <div className="h-3 w-40 rounded-full bg-gray-200" />
              <div className="h-7 w-64 rounded-full bg-gray-200" />
            </div>
          </div>
          <div className="h-9 w-40 rounded-full bg-gray-200" />
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-gray-100 shadow-sm h-[260px] sm:h-[320px] lg:h-[360px] animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200" />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-32 rounded-full bg-gray-200" />
            <div className="h-4 w-16 rounded-full bg-gray-200" />
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={`brand-product-skeleton-${i}`}
                className="rounded-3xl border border-gray-100 bg-white p-4 shadow-sm animate-pulse space-y-4"
              >
                <div className="h-40 rounded-2xl bg-gray-100" />
                <div className="h-4 w-24 rounded-full bg-gray-200" />
                <div className="h-5 w-3/4 rounded-full bg-gray-200" />
                <div className="h-4 w-full rounded-full bg-gray-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!brand && products.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-semibold text-gray-900">Brand not found</h1>
        <p className="mt-4 text-gray-600">The brand you are looking for does not exist.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center text-sm font-medium text-[#136f6a]"
        >
          Return to home <span aria-hidden className="ml-2">→</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-12">
      <header className="flex flex-col gap-4">
        <Link to="/" className="text-sm text-[#136f6a] flex items-center gap-2 w-fit">
          <span aria-hidden>←</span> Back to home
        </Link>
        <div className="flex items-center gap-6">
          {brand?.logo && (
            <img
              src={brand.logo}
              alt={brand.name}
              className="h-20 w-20 object-contain rounded-2xl border border-gray-200 bg-white p-3"
            />
          )}
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a]">Partner Company</p>
            <h1 className="mt-2 text-4xl font-bold text-gray-900">
              {brand?.name ?? 'Brand'}
            </h1>
          </div>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 w-fit rounded-full bg-[#45C5BE] px-6 py-3 text-sm font-medium text-white shadow hover:bg-[#36aaa5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
        >
          Request product brochure
          <span aria-hidden>→</span>
        </Link>
      </header>

      {carouselImages.length > 0 && (
        <section className="relative overflow-hidden rounded-3xl bg-[#0f3d3b] shadow-sm h-[320px] sm:h-[380px] lg:h-[420px]">
          {/* Base gradient to avoid blur artifacts on low-res images */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f3d3b] via-[#0f3d3b]/70 to-[#0f3d3b]/30" aria-hidden="true" />

          {/* Image */}
          <img
            src={carouselImages[carouselIndex]}
            alt={`${brand?.name ?? 'Brand'} showcase ${carouselIndex + 1}`}
            className="h-full w-full object-contain mix-blend-normal"
            style={{ imageRendering: 'auto' }}
          />

          {/* Foreground gradient like category carousel */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-transparent"
            aria-hidden="true"
          />

          {/* Text overlay */}
          <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 md:px-16 text-white">
            <p className="uppercase tracking-[0.3em] text-xs sm:text-sm text-[#7fe1d9] mb-2">
              Brand spotlight
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold max-w-xl">
              {brand?.name ?? 'Brand products'}
            </h2>
            {brand?.description && (
              <p className="mt-3 max-w-xl text-sm sm:text-base text-white/85">
                {brand.description}
              </p>
            )}
          </div>

          {/* Controls */}
          <button
            type="button"
            onClick={goPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-gray-700 shadow hover:bg-white"
            aria-label="Previous product image"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={goNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-gray-700 shadow hover:bg-white"
            aria-label="Next product image"
          >
            ›
          </button>

          {/* Dots */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {carouselImages.map((_, index) => (
              <button
                type="button"
                key={`carousel-dot-${index}`}
                className={`h-2 rounded-full transition-all ${
                  carouselIndex === index ? 'w-8 bg-white' : 'w-2 bg-white/60'
                }`}
                onClick={() => setCarouselIndex(index)}
                aria-label={`Go to image ${index + 1}`}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-gray-900">Products</h2>
          <span className="text-sm text-gray-500">{products.length} item(s)</span>
        </div>
        {products.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-8 text-gray-600">
            We are curating products for this brand. Please check back soon or contact our sales desk for a tailored list.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={{ ...product, categoryLabel: 'Product' }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default BrandPage;

