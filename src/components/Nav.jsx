import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Search, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@radix-ui/react-dropdown-menu';
import horiLogo from '../assets/hori-logo.png';
import useFirestoreCollection from '../hooks/useFirestoreCollection';
import {
  fallbackCategories,
  fallbackProducts,
  fallbackBrands,
} from '../data/fallbackCatalog';

const Nav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [openSubcategoryFor, setOpenSubcategoryFor] = useState(null);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();

  const categoriesQuery = useMemo(() => ({ orderBy: ['order', 'asc'] }), []);
  const productsQuery = useMemo(() => ({ orderBy: ['name', 'asc'] }), []);
  const brandsQuery = useMemo(() => ({ orderBy: ['name', 'asc'] }), []);

  const { data: categories = fallbackCategories, loading: categoriesLoading } = useFirestoreCollection(
    'categories',
    fallbackCategories,
    categoriesQuery,
  );

  // Debug: Log when categories are loaded
  useEffect(() => {
    if (!categoriesLoading && categories.length > 0) {
      console.log('[Nav] Categories loaded:', categories.map(c => c.name).join(', '));
    }
  }, [categories, categoriesLoading]);
  const { data: products = fallbackProducts } = useFirestoreCollection(
    'products',
    fallbackProducts,
    productsQuery,
  );
  const { data: brands = fallbackBrands } = useFirestoreCollection(
    'brands',
    fallbackBrands,
    brandsQuery,
  );

  const suggestedProducts = useMemo(() => products.slice(0, 4), [products]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      setFilteredProducts([]);
      return;
    }

    setFilteredProducts(
      products.filter((product) => {
        const name = product.name?.toLowerCase() ?? '';
        const id = product.id?.toLowerCase() ?? '';
        return name.includes(normalized) || id.includes(normalized);
      }),
    );
  };

  const handleSearchResultClick = (product) => {
    setSearchOverlayOpen(false);
    setSearchQuery('');
    setFilteredProducts([]);
    navigate(`/${product.categoryId}/${product.id}`);
  };

  useEffect(() => {
    if (!searchOverlayOpen) return undefined;

    const timeout = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleKeydown = (event) => {
      if (event.key === 'Escape') {
        setSearchOverlayOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeydown);

    return () => {
      clearTimeout(timeout);
      document.removeEventListener('keydown', handleKeydown);
    };
  }, [searchOverlayOpen]);

  const getCategoryLabel = (categoryId) =>
    categories.find((category) => category.id === categoryId)?.name ?? 'Category';

  useEffect(() => {
    if (!searchOverlayOpen) {
      setSearchQuery('');
      setFilteredProducts([]);
    }
  }, [searchOverlayOpen]);

  const getLinkClasses = ({ isActive }) => {
    const baseClasses = "whitespace-nowrap transition-colors duration-300";
    if (isActive) return `${baseClasses} w-auto text-[#45C5BE] `;
    return scrolled 
      ? `${baseClasses} w-auto text-white/90 hover:text-white`
      : `${baseClasses} w-auto text-gray-800 hover:text-[#45C5BE]`;
  };

  // ... (mobileMenu and searchOverlay definitions remain the same as before)

  const mobileMenu = (
    <div className="fixed inset-0 bg-white z-50 p-6 overflow-y-auto">
      <div className="flex justify-end">
        <button onClick={() => {
          setMobileMenuOpen(false);
          setMobileCategoriesOpen(false);
        }} className="text-gray-700">
          <X className="h-6 w-6" />
        </button>
      </div>
      <div className="mt-8 space-y-6">
        <NavLink 
          onClick={() => setMobileMenuOpen(false)} 
          to="/" 
          className="block text-2xl font-semibold text-gray-800"
        >
          Home
        </NavLink>
        <NavLink 
          onClick={() => setMobileMenuOpen(false)} 
          to="/about" 
          className="block text-2xl font-semibold text-gray-800"
        >
          About Us
        </NavLink>
        <div className="block">
          <div 
            className="flex items-center justify-between text-2xl font-semibold text-gray-800 cursor-pointer"
            onClick={() => setMobileCategoriesOpen(prev => !prev)}
          >
            <span>Categories</span>
            <ChevronDown 
              className={`h-5 w-5 transform transition-transform duration-300 ${mobileCategoriesOpen ? 'rotate-180' : ''}`}
            />
          </div>
          {mobileCategoriesOpen && (
            <div className="mt-2 space-y-3 pl-2">
              {categories.map((category) => {
                const hasSubcategories =
                  Array.isArray(category.subcategories) && category.subcategories.length > 0;
                const isOpen = openSubcategoryFor === category.id;

                return (
                  <div key={category.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <NavLink
                        onClick={() => setMobileMenuOpen(false)}
                        to={`/category/${category.id}`}
                        className="text-xl text-gray-700 hover:text-teal-500"
                      >
                        {category.name}
                      </NavLink>
                      {hasSubcategories && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setOpenSubcategoryFor((prev) =>
                              prev === category.id ? null : category.id,
                            );
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                          aria-label={`Toggle subcategories for ${category.name}`}
                        >
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                          />
                        </button>
                      )}
                    </div>
                    {hasSubcategories && isOpen && (
                      <div className="ml-4 border-l border-gray-200 pl-3 space-y-1.5">
                        {category.subcategories.map((sub) => (
                          <NavLink
                            key={sub.id}
                            onClick={() => setMobileMenuOpen(false)}
                            to={`/category/${category.id}?sub=${sub.id}`}
                            className="block text-base text-gray-600 hover:text-teal-500"
                          >
                            {sub.name}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="pt-4">
          <p className="text-2xl font-semibold text-gray-800">Principal Partners</p>
          <div className="mt-4 grid grid-cols-1 gap-4 border border-gray-200 rounded-2xl p-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Companies</p>
              <ul className="mt-2 space-y-2 text-lg text-gray-700">
                {brands.map((partner) => (
                  <li key={`mobile-partner-${partner.id}`}>
                    <NavLink
                      onClick={() => setMobileMenuOpen(false)}
                      to={`/brand/${partner.id}`}
                      className="hover:text-[#45C5BE]"
                    >
                      {partner.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Categories</p>
              <ul className="mt-2 space-y-2 text-lg text-gray-700">
                {categories.map((category) => (
                  <li key={`mobile-category-${category.id}`}>
                    <NavLink
                      onClick={() => setMobileMenuOpen(false)}
                      to={`/category/${category.id}`}
                      className="hover:text-[#45C5BE]"
                    >
                      {category.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <NavLink 
          onClick={() => setMobileMenuOpen(false)} 
          to="/contact" 
          className="block text-2xl font-semibold text-gray-800"
        >
          Contact
        </NavLink>
      </div>
    </div>
  );

  const searchOverlay = (
    <div
      className="fixed inset-0 bg-white/95 backdrop-blur-lg z-50 p-6 sm:p-10 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex justify-end">
          <button
            onClick={() => setSearchOverlayOpen(false)}
            className="text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
            aria-label="Close search"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="mt-8 space-y-6">
          <h2 id="search-dialog-title" className="text-xl font-semibold text-gray-900 mb-4">Search products</h2>
          <div className="rounded-full border border-gray-200 bg-white px-4 py-2.5 flex items-center shadow-sm">
            <Search className="h-5 w-5 text-gray-400 flex-shrink-0" />
            <input 
              ref={searchInputRef}
              type="text" 
              placeholder="Search by product or catalogue code" 
              value={searchQuery}
              onChange={handleSearch}
              className="ml-3 flex-1 bg-transparent border-none outline-none text-base placeholder-gray-500"
            />
          </div>

          <div className="space-y-6">
            {searchQuery ? (
              filteredProducts.length > 0 ? (
                <div className="space-y-4">
                  {filteredProducts.map((product) => (
                    <button
                      type="button"
                      key={product.id}
                      onClick={() => handleSearchResultClick(product)}
                      className="w-full text-left rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm transition hover:border-[#45C5BE] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
                    >
                      <p className="text-sm uppercase tracking-[0.2em] text-[#136f6a]">
                        {getCategoryLabel(product.categoryId)}
                      </p>
                      <p className="mt-1 text-lg font-medium text-gray-900">{product.name}</p>
                      <p className="mt-1 text-sm text-gray-500">Product code: {product.id}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No products found. Try another keyword.</p>
              )
            ) : (
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-[#136f6a] mb-3">Popular Searches</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {suggestedProducts.map((product) => (
                    <button
                      type="button"
                      key={product.id}
                      onClick={() => handleSearchResultClick(product)}
                      className="rounded-2xl border border-gray-200 bg-white px-5 py-4 text-left shadow-sm transition hover:border-[#45C5BE] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
                    >
                      <p className="text-sm font-medium text-gray-900">{product.name}</p>
                      <p className="mt-1 text-xs uppercase tracking-wide text-gray-500">
                        {getCategoryLabel(product.categoryId)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <nav className={`flex items-center px-6 py-4 sticky top-0 z-50 transition-all duration-500 ${scrolled ? 'bg-gradient-to-r from-[#0F3D3B]/95 via-[#135B54]/90 to-[#197C72]/90 shadow-md backdrop-blur' : 'bg-white'}`}>
      <div className="flex items-center w-1/4">
        <NavLink to="/" className="flex items-center">
          <img src={horiLogo} alt="HORI Logo" className="h-8 w-auto" />
        </NavLink>
      </div>
      
      <div className="hidden min-[896px]:flex items-center justify-center flex-1">
        <div className="flex gap-10">
          <NavLink to="/" className={getLinkClasses}>Home</NavLink>
          <NavLink to="/about" className={getLinkClasses}>About Us</NavLink>
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`w-full whitespace-nowrap transition-colors duration-300 ${
                scrolled
                  ? 'text-white/90 hover:text-white flex items-center'
                  : 'text-gray-700 hover:text-teal-500 flex place-items-center'
              }`}
            >
              Categories <ChevronDown className="ml-1 h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white rounded-lg shadow-lg p-3 mt-2 border min-w-[320px]">
              {categories.map((category) => {
                const hasSubcategories =
                  Array.isArray(category.subcategories) && category.subcategories.length > 0;

                return (
                  <div
                    key={category.id}
                    className="px-2 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <NavLink
                        to={`/category/${category.id}`}
                        className="flex-1 whitespace-nowrap text-gray-700 text-sm transition-colors hover:text-[#136f6a]"
                      >
                        {category.name}
                      </NavLink>
                      {hasSubcategories && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setOpenSubcategoryFor((prev) =>
                              prev === category.id ? null : category.id,
                            );
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                          aria-label={`Toggle subcategories for ${category.name}`}
                        >
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${
                              openSubcategoryFor === category.id ? 'rotate-90' : ''
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {hasSubcategories && openSubcategoryFor === category.id && (
                      <div className="mt-1 ml-3 border-l border-gray-200 pl-3 space-y-1">
                        {category.subcategories.map((sub) => (
                          <NavLink
                            key={sub.id}
                            to={`/category/${category.id}?sub=${sub.id}`}
                            className="block text-xs text-gray-600 hover:text-[#136f6a] whitespace-nowrap"
                          >
                            {sub.name}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger className={`w-full whitespace-nowrap transition-colors duration-300 ${
          scrolled
            ? "text-white/90 hover:text-white flex items-center"
            : "text-gray-700 hover:text-teal-500 flex place-items-center"
        }`}>
              Principal Partners <ChevronDown className={"ml-1 h-4 w-4"} />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white rounded-xl shadow-lg p-5 mt-2 border min-w-[420px]">
              <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a] mb-4">Our principal partners</p>
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Companies</p>
                  <div className="space-y-2">
                    {brands.map((partner) => (
                      <DropdownMenuItem key={partner.id} className="px-0 py-1" asChild>
                        <NavLink
                          to={`/brand/${partner.id}`}
                          className="block text-sm text-gray-700 transition-colors hover:text-[#136f6a]"
                        >
                          {partner.name}
                        </NavLink>
                      </DropdownMenuItem>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Categories</p>
                  <div className="space-y-2">
                    {categories.map((category) => (
                      <DropdownMenuItem key={`principal-${category.id}`} className="px-0 py-1" asChild>
                        <NavLink
                          to={`/category/${category.id}`}
                          className="block text-sm text-gray-700 transition-colors hover:text-[#136f6a]"
                        >
                          {category.name}
                        </NavLink>
                      </DropdownMenuItem>
                    ))}
                  </div>
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <NavLink to="/contact" className={getLinkClasses}>Contact</NavLink>
        </div>
      </div>
      
      <div className="flex items-center justify-end flex-1 min-[896px]:w-1/4 gap-2">
        <div className={`relative flex items-center rounded-full px-2 py-2 transition-colors duration-300 ${scrolled ? 'bg-white/10 border border-white/15' : 'bg-gray-200'}`}>
          <input 
            type="text" 
            placeholder="Search" 
            className="bg-transparent border-none outline-none w-16 max-[895px]:w-20 min-[896px]:w-40 placeholder-gray-500 text-xs max-[895px]:text-xs min-[896px]:text-sm"
            onFocus={() => setSearchOverlayOpen(true)}
          />
          <Search className={`h-4 w-4 ml-1 ${scrolled ? 'text-white/80' : 'text-gray-500'}`} />
        </div>
        <div className="flex items-center max-[895px]:flex min-[896px]:hidden">
          <button onClick={() => setMobileMenuOpen(true)} className="text-gray-700 focus:outline-none">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {mobileMenuOpen && mobileMenu}
      {searchOverlayOpen && searchOverlay}
    </nav>
  );
};

export default Nav;

