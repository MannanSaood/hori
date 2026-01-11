import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import useFirestoreCollection from '../hooks/useFirestoreCollection';
import { fallbackCategories, fallbackProducts } from '../data/fallbackCatalog';

const buildFallbackProducts = (categoryId) =>
  fallbackProducts.filter((product) => product.categoryId === categoryId);

const CategoryPage = () => {
  const { category: categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const activeSubCategoryId = searchParams.get('sub');

  const categoriesQuery = useMemo(() => ({ orderBy: ['order', 'asc'] }), []);

  const {
    data: categories = fallbackCategories,
    loading: categoriesLoading,
  } = useFirestoreCollection('categories', fallbackCategories, categoriesQuery);

  const fallbackProductsForCategory = useMemo(
    () => buildFallbackProducts(categoryId),
    [categoryId],
  );

  const productsQuery = useMemo(
    () => ({
      where: ['categoryId', '==', categoryId],
      orderBy: ['name', 'asc'],
    }),
    [categoryId],
  );

  const { data: productsFromDb, loading: productsLoading } = useFirestoreCollection(
    'products',
    fallbackProductsForCategory,
    productsQuery,
  );

  const products = useMemo(() => {
    // If we're loading, show fallback temporarily
    if (productsLoading) return fallbackProductsForCategory;
    // If we have data from Firebase (even if empty), use it
    // Only use fallback if productsFromDb is undefined (hook error/not initialized)
    if (productsFromDb === undefined || productsFromDb === null) {
      return fallbackProductsForCategory;
    }
    return productsFromDb;
  }, [fallbackProductsForCategory, productsFromDb, productsLoading]);

  // Apply client-side subcategory filter when a subcategory is selected
  const filteredProducts = useMemo(() => {
    if (!activeSubCategoryId) return products;
    return products.filter(
      (product) =>
        product.subCategoryId === activeSubCategoryId ||
        product.hospitalSubCategoryId === activeSubCategoryId,
    );
  }, [activeSubCategoryId, products]);

  const category = useMemo(
    () => categories.find((item) => item.id === categoryId),
    [categories, categoryId],
  );

  const [carouselIndex, setCarouselIndex] = useState(0);

  const carouselImages = useMemo(() => {
    const sourceProducts =
      filteredProducts.length || !products.length
        ? filteredProducts.length
          ? filteredProducts
          : fallbackProductsForCategory
        : products;
    const images = sourceProducts.flatMap((product) => {
      if (Array.isArray(product.gallery) && product.gallery.length > 0) {
        return product.gallery;
      }
      return product.heroImage ? [product.heroImage] : [];
    });
    return images.slice(0, 12); // keep carousel focused
  }, [fallbackProductsForCategory, filteredProducts, products]);

  const goNext = () => {
    setCarouselIndex((prev) => (prev === carouselImages.length - 1 ? 0 : prev + 1));
  };

  const goPrevious = () => {
    setCarouselIndex((prev) => (prev === 0 ? carouselImages.length - 1 : prev - 1));
  };

  const isLoadingCategory = categoriesLoading && !category;
  const isLoadingProducts = productsLoading && !productsFromDb && !fallbackProductsForCategory.length;

  if (isLoadingCategory || isLoadingProducts) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-10">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-24 rounded-full bg-gray-200" />
          <div className="h-8 w-2/3 rounded-full bg-gray-200" />
          <div className="h-4 w-1/2 rounded-full bg-gray-200" />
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
                key={`product-skeleton-${i}`}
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

  if (!category && filteredProducts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-semibold text-gray-900">Category not found</h1>
        <p className="mt-4 text-gray-600">The category you are looking for does not exist.</p>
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
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a]">Catalogue category</p>
          <h1 className="mt-2 text-4xl font-bold text-gray-900">
            {category?.name ?? 'Category'}
          </h1>
        </div>
        {category?.description && (
          <p className="max-w-3xl text-base text-gray-600">{category.description}</p>
        )}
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
          {/* Background layer to prevent visible blur when images are low-res */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f3d3b] via-[#0f3d3b]/70 to-[#0f3d3b]/30" aria-hidden="true" />

          {/* Image layer */}
          <img
            src={carouselImages[carouselIndex]}
            alt={`Category showcase ${carouselIndex + 1}`}
            className="h-full w-full object-contain mix-blend-normal"
            style={{ imageRendering: 'auto' }}
          />

          {/* Foreground gradient overlay to match home hero styling */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-transparent"
            aria-hidden="true"
          />

          {/* Text overlay */}
          <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 md:px-16 text-white">
            <p className="uppercase tracking-[0.3em] text-xs sm:text-sm text-[#7fe1d9] mb-2">
              Category spotlight
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold max-w-xl">
              {category?.name ?? 'Category products'}
            </h2>
            {category?.description && (
              <p className="mt-3 max-w-xl text-sm sm:text-base text-white/85">
                {category.description}
              </p>
            )}
          </div>

          {/* Navigation controls */}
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
          <span className="text-sm text-gray-500">{filteredProducts.length} item(s)</span>
        </div>
        {filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-8 text-gray-600">
            We are curating products for this category. Please check back soon or contact our sales desk for a tailored list.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={{ ...product, categoryLabel: category?.name ?? 'Category' }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default CategoryPage;