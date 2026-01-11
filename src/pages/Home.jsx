import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useFirestoreCollection from '../hooks/useFirestoreCollection';
import {
  fallbackHeroSlides,
  fallbackCategories,
  fallbackBrands,
  fallbackProducts,
} from '../data/fallbackCatalog';

const Home = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const navigate = useNavigate();

  const heroSlidesQuery = useMemo(() => ({ orderBy: ['order', 'asc'] }), []);
  const categoriesQuery = useMemo(() => ({ orderBy: ['order', 'asc'] }), []);
  const brandsQuery = useMemo(() => ({ orderBy: ['name', 'asc'] }), []);
  const productsQuery = useMemo(() => ({ orderBy: ['name', 'asc'] }), []);

  const {
    data: heroSlidesFromDb,
    loading: heroSlidesLoading,
  } = useFirestoreCollection('heroSlides', fallbackHeroSlides, heroSlidesQuery);

  const {
    data: categoriesFromDb,
    loading: categoriesLoading,
  } = useFirestoreCollection('categories', fallbackCategories, categoriesQuery);

  const {
    data: brandsFromDb,
    loading: brandsLoading,
  } = useFirestoreCollection('brands', fallbackBrands, brandsQuery);

  const {
    data: productsFromDb,
    loading: productsLoading,
  } = useFirestoreCollection('products', fallbackProducts, productsQuery);

  const products = useMemo(() => {
    if (productsLoading) return fallbackProducts;
    if (!productsFromDb || productsFromDb.length === 0) return fallbackProducts;
    return productsFromDb;
  }, [productsFromDb, productsLoading]);

  // Build a map of representative image per category based on products
  const categoryCoverImages = useMemo(() => {
    const map = {};

    products.forEach((product) => {
      if (!product.categoryId) return;

      const existing = map[product.categoryId];
      if (existing) return;

      const images = Array.isArray(product.gallery) && product.gallery.length > 0
        ? product.gallery
        : product.heroImage
          ? [product.heroImage]
          : [];

      if (images.length > 0) {
        // First found product image per category becomes the cover
        map[product.categoryId] = images[0];
      }
    });

    return map;
  }, [products]);

  // Prefer Firestore data when available, but always ensure we have images / logos
  const heroSlides = useMemo(() => {
    if (heroSlidesLoading) return fallbackHeroSlides;
    if (!heroSlidesFromDb || heroSlidesFromDb.length === 0) return fallbackHeroSlides;

    return heroSlidesFromDb.map((slide, index) => {
      const fallbackById = fallbackHeroSlides.find((item) => item.id === slide.id);
      const fallbackByIndex = fallbackHeroSlides[index] ?? fallbackHeroSlides[0];
      const fallback = fallbackById || fallbackByIndex;

      // Try to derive a category from ctaHref like "/category/respiratory-care"
      const href = slide.ctaHref || fallback?.ctaHref || '';
      const categoryFromHref = href.startsWith('/category/') ? href.split('/')[2] : null;
      const categoryImage = categoryFromHref ? categoryCoverImages[categoryFromHref] : null;

      // Prefer explicitly set image (from Firestore or fallback) over dynamic category image
      const explicitImage = slide.image || fallback?.image;
      
      return {
        ...fallback,
        ...slide,
        image: explicitImage || categoryImage || fallbackHeroSlides[0]?.image || null,
      };
    });
  }, [categoryCoverImages, heroSlidesFromDb, heroSlidesLoading]);

  const categories = useMemo(() => {
    if (categoriesLoading) return fallbackCategories;
    if (!categoriesFromDb || categoriesFromDb.length === 0) return fallbackCategories;

    return categoriesFromDb.map((category) => {
      const fallback = fallbackCategories.find((item) => item.id === category.id);
      return {
        ...fallback,
        ...category,
        banner: categoryCoverImages[category.id] || category.banner || fallback?.banner || null,
        description: category.description || fallback?.description || '',
      };
    });
  }, [categoriesFromDb, categoriesLoading, categoryCoverImages]);

  const brands = useMemo(() => {
    if (brandsLoading) return fallbackBrands;
    if (!brandsFromDb || brandsFromDb.length === 0) return fallbackBrands;

    return brandsFromDb.map((brand) => {
      const fallback = fallbackBrands.find(
        (item) => item.id === brand.id || item.name.toLowerCase() === brand.name?.toLowerCase(),
      );
      return {
        ...fallback,
        ...brand,
        logo: brand.logo || fallback?.logo || null,
      };
    });
  }, [brandsFromDb, brandsLoading]);

  const slideCount = heroSlides.length || fallbackHeroSlides.length;

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideCount);
    }, 6000);

    return () => clearInterval(intervalId);
  }, [slideCount]);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const visibleCategories = useMemo(() => categories.slice(0, 6), [categories]);
  const marqueeCategories = useMemo(
    () => [...visibleCategories, ...visibleCategories],
    [visibleCategories]
  );
  const marqueeBrands = useMemo(() => [...brands, ...brands], [brands]);
  const isInitialLoading =
    heroSlidesLoading && categoriesLoading && brandsLoading && productsLoading;

  if (isInitialLoading) {
    return (
      <div className="container mx-auto px-6 py-12 space-y-12">
        {/* Hero skeleton */}
        <section className="overflow-hidden relative w-full h-[420px] sm:h-[460px] rounded-3xl bg-gray-100 animate-pulse">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200" />
        </section>

        {/* Categories skeleton */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-3 w-40 rounded-full bg-gray-200" />
              <div className="h-7 w-64 rounded-full bg-gray-200" />
            </div>
            <div className="h-9 w-32 rounded-full border border-gray-200 bg-gray-100" />
          </div>
          <div className="flex gap-6 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={`home-category-skeleton-${i}`}
                className="h-60 w-[260px] flex-shrink-0 rounded-3xl border border-gray-100 bg-white shadow-sm space-y-4 p-4 animate-pulse"
              >
                <div className="h-32 rounded-2xl bg-gray-100" />
                <div className="h-4 w-32 rounded-full bg-gray-200" />
                <div className="h-3 w-full rounded-full bg-gray-100" />
              </div>
            ))}
          </div>
        </section>

        {/* Brands skeleton */}
        <section className="space-y-6">
          <div className="space-y-2">
            <div className="h-3 w-32 rounded-full bg-gray-200" />
            <div className="h-7 w-80 rounded-full bg-gray-200" />
          </div>
          <div className="flex gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={`home-brand-skeleton-${i}`}
                className="h-20 w-[160px] flex-shrink-0 rounded-2xl border border-gray-100 bg-white shadow-sm animate-pulse"
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 relative">
      {/* Hero Slider Section */}
      <section
        aria-label="Featured product collections"
        className="overflow-hidden relative w-full h-[420px] sm:h-[460px] rounded-3xl mb-20 bg-gray-100"
      >
        <div
          className="flex transition-transform duration-700 ease-out h-full"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {heroSlides.map((slide) => (
            <article
              key={slide.id}
              className="relative w-full flex-shrink-0 h-full"
            >
              <div className="absolute inset-0">
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0f3d3b]/90 via-[#0f3d3b]/40 to-transparent" aria-hidden="true" />
              </div>
              <div className="relative z-10 h-full flex flex-col justify-center px-8 sm:px-12 md:px-20 text-white">
                <p className="uppercase tracking-[0.3em] text-sm text-[#7fe1d9] mb-3">
                  Featured Collection
                </p>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold max-w-2xl">
                  {slide.title}
                </h2>
                <p className="mt-4 text-base sm:text-lg max-w-2xl text-white/80">
                  {slide.description}
                </p>
                <button
                  type="button"
                className="self-start mt-8 inline-flex items-center gap-2 rounded-full bg-[#45C5BE] px-6 py-3 text-white text-sm font-medium shadow-md hover:bg-[#36aaa5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
                  onClick={() => navigate(slide.ctaHref)}
                >
                  {slide.ctaLabel}
                  <span aria-hidden className="text-lg">→</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-4">
          <button
            type="button"
            className="rounded-full bg-white/40 border border-white/60 shadow-sm p-2 backdrop-blur-md hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Previous slide"
            onClick={() => setCurrentSlide((prev) => (prev === 0 ? slideCount - 1 : prev - 1))}
          >
            <span aria-hidden>‹</span>
          </button>

          <div className="flex gap-2" role="tablist" aria-label="slide selector">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-selected={currentSlide === index}
                className={`h-2 rounded-full transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  currentSlide === index ? 'w-8 bg-[#136f6a]' : 'w-2 bg-white/70'
                }`}
                onClick={() => setCurrentSlide(index)}
              />
            ))}
          </div>

          <button
            type="button"
            className="rounded-full bg-white/40 border border-white/60 shadow-sm p-2 backdrop-blur-md hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Next slide"
            onClick={() => setCurrentSlide((prev) => (prev === slideCount - 1 ? 0 : prev + 1))}
          >
            <span aria-hidden>›</span>
          </button>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mb-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-10">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-[#136f6a]">Explore</p>
            <h2 className="text-3xl font-semibold text-gray-900">Categories we offer</h2>
          </div>
          <Link
            to="/contact"
            className="self-start rounded-full border border-[#45C5BE] px-6 py-2 text-sm font-medium text-[#136f6a] hover:bg-[#45C5BE] hover:text-white transition-colors"
          >
            Talk to an expert
          </Link>
        </div>

        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent" aria-hidden="true" />
          <div
            className="flex gap-6 animate-marquee"
            onMouseEnter={(event) => {
              event.currentTarget.style.animationPlayState = 'paused';
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.animationPlayState = 'running';
            }}
          >
            {marqueeCategories.map((category, index) => (
              <Link
                key={`${category.id}-${index}`}
                to={`/category/${category.id}`}
                className="group relative flex w-[260px] flex-shrink-0 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition-transform hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
              >
              <div className="flex w-full flex-col">
                <div className="relative h-56 w-full bg-white flex items-center justify-center p-8">
                  <img
                    src={category.banner}
                    alt={category.name}
                    className="relative z-10 max-h-full max-w-full object-contain"
                    loading="lazy"
                  />
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="relative z-10 p-6">
                  <h3 className="text-lg font-semibold text-gray-900">{category.name}</h3>
                  <p className="mt-2 text-sm text-gray-600 leading-snug min-h-[3.5rem]">
                    {category.description}
                  </p>
                  <span className="mt-4 inline-flex items-center text-sm font-medium text-[#136f6a]">
                    Browse catalog <span aria-hidden className="ml-2">→</span>
                  </span>
                </div>
              </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Blue Section */}
      <div 
        className="fixed bottom-0 left-0 w-[30%] transition-all duration-500 ease-in-out"
        style={{
          transform: `translateY(${Math.min(scrollY / 2, 100)}px)`,
        }}
      >
        <div className="bg-[#45C5BE] h-16 rounded-tr-[100px]" aria-hidden="true"></div>
      </div>

      {/* Brands Section */}
      <section className="mb-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-[#136f6a]">partners</p>
            <h2 className="text-3xl font-semibold text-gray-900">Brands we work with</h2>
          </div>
          <p className="text-sm text-gray-600 max-w-xl">
            We collaborate with manufacturers known for clinical excellence and regulatory compliance.
          </p>
        </div>

        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent" aria-hidden="true" />
          <div
            className="flex gap-6 animate-marquee-fast"
            onMouseEnter={(event) => {
              event.currentTarget.style.animationPlayState = 'paused';
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.animationPlayState = 'running';
            }}
          >
            {marqueeBrands.map((brand, index) => (
              <Link
                key={`${brand.id}-${index}`}
                to={`/brand/${brand.id}`}
                className="flex h-28 w-[180px] flex-shrink-0 items-center justify-center rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
              >
                <img
                  src={brand.logo}
                  alt={`${brand.name} logo`}
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;