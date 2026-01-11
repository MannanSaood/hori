import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import useFirestoreDocument from '../hooks/useFirestoreDocument';
import { fallbackCategories, fallbackProducts } from '../data/fallbackCatalog';
import SizeVariants from '../components/SizeVariants';

const ProductView = () => {
  const { category: categoryId, product: productId } = useParams();
  const [currentSlide, setCurrentSlide] = useState(0);

  const fallbackCategory = useMemo(
    () => fallbackCategories.find((category) => category.id === categoryId) ?? null,
    [categoryId],
  );

  const fallbackProduct = useMemo(() => {
    const productMatch = fallbackProducts.find((item) => item.id === productId);
    return productMatch ?? null;
  }, [productId]);

  const {
    data: category,
    loading: categoryLoading,
  } = useFirestoreDocument('categories', categoryId, fallbackCategory);
  const {
    data: product,
    loading: productLoading,
  } = useFirestoreDocument('products', productId, fallbackProduct);

  const resolvedCategory = category ?? fallbackCategory;
  const resolvedProduct = product ?? fallbackProduct;

  const slideImages = useMemo(() => {
    if (Array.isArray(resolvedProduct?.gallery) && resolvedProduct.gallery.length) {
      return resolvedProduct.gallery;
    }
    if (resolvedProduct?.heroImage) {
      return [resolvedProduct.heroImage];
    }
    return ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'];
  }, [resolvedProduct]);

  const categoryName = resolvedCategory?.name ?? 'Category';
  const categoryPath = resolvedCategory
    ? `/category/${resolvedCategory.id}`
    : categoryId
      ? `/category/${categoryId}`
      : '/';
  const overview = resolvedProduct?.overview
    ?? 'Product details are being updated. Contact our team for the latest specification sheet.';
  const highlights = Array.isArray(resolvedProduct?.highlights) ? resolvedProduct.highlights : [];

  // Start from a random image each time the page loads
  useEffect(() => {
    if (!slideImages.length) return;
    const randomIndex = Math.floor(Math.random() * slideImages.length);
    setCurrentSlide(randomIndex);
  }, [slideImages]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === slideImages.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? slideImages.length - 1 : prev - 1));
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  const isLoading =
    (productLoading || categoryLoading) && !resolvedProduct && !fallbackProduct;

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col gap-12 lg:flex-row">
          {/* Image skeleton */}
          <div className="lg:w-1/2">
            <div className="relative overflow-hidden rounded-3xl bg-gray-100 shadow-lg h-[360px] sm:h-[400px] lg:h-[440px] animate-pulse" />
            <div className="mt-6 flex gap-3 overflow-x-auto pb-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={`product-thumb-skeleton-${i}`}
                  className="h-16 w-20 flex-shrink-0 rounded-2xl bg-gray-100 animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* Info skeleton */}
          <div className="lg:w-1/2 space-y-6 animate-pulse">
            <div className="space-y-3">
              <div className="h-3 w-32 rounded-full bg-gray-200" />
              <div className="h-8 w-3/4 rounded-full bg-gray-200" />
              <div className="h-4 w-40 rounded-full bg-gray-200" />
            </div>
            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm space-y-3">
              <div className="h-5 w-40 rounded-full bg-gray-200" />
              <div className="h-4 w-full rounded-full bg-gray-100" />
              <div className="h-4 w-5/6 rounded-full bg-gray-100" />
              <div className="h-4 w-2/3 rounded-full bg-gray-100" />
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="h-11 w-full rounded-full bg-gray-200" />
              <div className="h-11 w-full rounded-full bg-gray-100" />
            </div>
            <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50 p-6">
              <div className="h-4 w-full rounded-full bg-gray-100" />
              <div className="h-4 w-2/3 rounded-full bg-gray-100 mt-2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!resolvedProduct) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-semibold text-gray-900">Product not found</h1>
        <p className="mt-4 text-gray-600">
          The product you are looking for might have been moved or is temporarily unavailable.
        </p>
        <Link
          to={resolvedCategory ? `/category/${resolvedCategory.id}` : '/'}
          className="mt-6 inline-flex items-center text-sm font-medium text-[#136f6a]"
        >
          {resolvedCategory ? 'Back to category' : 'Return home'}
          <span aria-hidden className="ml-2">→</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex flex-col gap-12 lg:flex-row">
        {/* Image Slider Section */}
        <div className="lg:w-1/2">
          <div className="relative overflow-hidden rounded-3xl bg-gray-50 shadow-lg h-[360px] sm:h-[400px] lg:h-[440px] flex items-center justify-center p-4">
            <img
              src={slideImages[currentSlide]}
              alt={`${resolvedProduct?.name ?? 'Product'} view ${currentSlide + 1}`}
              className="max-h-full max-w-full object-contain bg-white"
              style={{ imageRendering: 'auto' }}
            />

            {slideImages.length > 1 && (
              <>
                <button
                  onClick={prevSlide}
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-gray-700 shadow transition hover:bg-white"
                  aria-label="Previous image"
                >
                  ‹
                </button>

                <button
                  onClick={nextSlide}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-gray-700 shadow transition hover:bg-white"
                  aria-label="Next image"
                >
                  ›
                </button>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {slideImages.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => goToSlide(index)}
                      aria-label={`Go to image ${index + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        currentSlide === index ? 'w-8 bg-white' : 'w-2 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

            <div className="mt-6 flex gap-3 overflow-x-auto pb-2">
            {slideImages.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => goToSlide(index)}
                className={`h-16 w-20 flex-shrink-0 overflow-hidden rounded-2xl border-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE] ${
                  currentSlide === index ? 'border-[#45C5BE]' : 'border-transparent'
                }`}
              >
                <img
                  src={image}
                  alt={`${resolvedProduct?.name ?? 'Product'} thumbnail ${index + 1}`}
                  className="h-full w-full object-contain bg-white"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info Section */}
        <div className="lg:w-1/2">
          <div className="flex flex-col gap-6">
            <div>
              <Link
                to={categoryPath}
                className="text-xs uppercase tracking-[0.3em] text-[#136f6a]"
              >
                {categoryName}
              </Link>
              <h1 className="mt-3 text-3xl sm:text-4xl font-bold text-gray-900">{resolvedProduct.name}</h1>
              <p className="mt-2 text-sm text-gray-500">Catalogue code: {resolvedProduct.id}</p>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">Product overview</h2>
              <p className="mt-3 text-gray-600 leading-relaxed">{overview}</p>

              {highlights.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2 text-sm text-gray-700">
                      <span aria-hidden className="mt-[6px] inline-block h-1.5 w-1.5 rounded-full bg-[#45C5BE]" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Size variants inline with product info */}
            {resolvedProduct?.sizeVariants
              && Array.isArray(resolvedProduct.sizeVariants)
              && resolvedProduct.sizeVariants.length > 0 && (
                <SizeVariants
                  sizeVariantIds={resolvedProduct.sizeVariants}
                  currentProductId={productId}
                  categoryId={categoryId}
                />
            )}

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                to="/contact"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-yellow-300 px-6 py-3 text-base font-medium text-gray-900 shadow hover:bg-yellow-400"
              >
                {resolvedProduct.priceHint || 'Request a quote'}
                <span aria-hidden>→</span>
              </Link>

              <Link
                to="/contact"
                className="flex w-full items-center justify-center rounded-full border-2 border-[#45C5BE] px-6 py-3 text-base font-medium text-[#136f6a] transition hover:bg-[#45C5BE] hover:text-white"
              >
                Contact us
              </Link>
            </div>

            <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-6 text-sm text-gray-600">
              <p>This product is available for bulk procurement, annual maintenance contracts, and clinical trials. Speak to our sales consultants for certifications and compliance documents.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductView;