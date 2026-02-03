import { useEffect, useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc, deleteDoc } from 'firebase/firestore';
import useFirestoreCollection from '../../hooks/useFirestoreCollection';
import { db } from '../../firebase/client';
import { fallbackProducts, fallbackCategories, fallbackBrands } from '../../data/fallbackCatalog';

const emptyForm = {
  id: '',
  name: '',
  categoryId: '',
  brandId: '',
  heroImage: '',
  gallery: '',
  overview: '',
  priceHint: '',
  status: 'active',
};

const Products = () => {
  const { data: dbProducts = [], loading, error } = useFirestoreCollection('products', []);
  const { data: dbCategories = [] } = useFirestoreCollection('categories', []);
  const { data: dbBrands = [] } = useFirestoreCollection('brands', []);

  // Hybrid Merging: Combine DB data with Fallback data
  // This ensures the user sees the full catalog (from code) + any overrides/edits (from DB)
  const products = useMemo(() => {
    const dbMap = new Map(dbProducts.map((p) => [p.id, p]));
    // Start with all DB products
    const merged = [...dbProducts];

    // Add fallback products that aren't in DB yet
    fallbackProducts.forEach((fp) => {
      // Check both ID and Name-slug to avoid duplicates if ID scheme differs
      const slug = fp.name.toLowerCase().replace(/\s+/g, '-');
      if (!dbMap.has(fp.id) && !dbMap.has(slug)) {
        merged.push({ ...fp, _isFallback: true }); // Mark as fallback for UI hints if needed
      }
    });

    return merged.filter(p => p && p.name).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [dbProducts]);

  const categories = useMemo(() => {
    const dbMap = new Map(dbCategories.map(c => [c.id, c]));
    const merged = [...dbCategories];
    fallbackCategories.forEach(fc => {
      if (!dbMap.has(fc.id)) merged.push(fc);
    });
    return merged.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [dbCategories]);

  const brands = useMemo(() => {
    const dbMap = new Map(dbBrands.map(b => [b.id, b]));
    const merged = [...dbBrands];
    fallbackBrands.forEach(fb => {
      if (!dbMap.has(fb.id)) merged.push(fb);
    });
    return merged.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [dbBrands]);

  const [form, setForm] = useState(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      id: product.id,
      name: product.name ?? '',
      categoryId: product.categoryId ?? '',
      brandId: product.brandId ?? '',
      heroImage: product.heroImage ?? '',
      gallery: Array.isArray(product.gallery) ? product.gallery.join(', ') : product.gallery ?? '',
      overview: product.overview ?? '',
      priceHint: product.priceHint ?? '',
      status: product.status ?? 'active',
    });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const productId = form.id?.trim() || form.name.toLowerCase().replace(/\s+/g, '-');
      if (!productId) {
        throw new Error('Product name is required');
      }

      // Parse gallery URLs (comma-separated)
      const galleryUrls = form.gallery
        ? form.gallery.split(',').map((url) => url.trim()).filter((url) => url.length > 0)
        : [];

      const payload = {
        name: form.name.trim(),
        categoryId: form.categoryId,
        brandId: form.brandId || null,
        heroImage: form.heroImage.trim() || null,
        gallery: galleryUrls.length > 0 ? galleryUrls : (form.heroImage.trim() ? [form.heroImage.trim()] : []),
        overview: form.overview.trim() || `${form.name.trim()} - Available for inquiry.`,
        priceHint: form.priceHint || 'Request a quote',
        status: form.status,
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'products', productId), payload, { merge: true });
      setFeedback({ type: 'success', message: 'Product saved successfully.' });
      resetForm();
    } catch (error) {
      console.error('Failed to save product', error);
      setFeedback({ type: 'error', message: error.message || 'Could not save product.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('Delete this product?')) return;

    try {
      await deleteDoc(doc(db, 'products', productId));
      setFeedback({ type: 'success', message: 'Product deleted.' });
      if (editingId === productId) resetForm();
    } catch (error) {
      console.error('Failed to delete product', error);
      setFeedback({ type: 'error', message: 'Could not delete product.' });
    }
  };

  useEffect(() => {
    if (feedback) {
      const timeout = setTimeout(() => setFeedback(null), 4000);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [feedback]);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const brandMap = useMemo(
    () => Object.fromEntries(brands.map((brand) => [brand.id, brand.name])),
    [brands],
  );

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit product' : 'Add new product'}
            </h2>
            <p className="text-sm text-gray-500">Manage catalogue items synced to the public site.</p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-slate-50"
            >
              Cancel edit
            </button>
          )}
        </div>

        <form className="mt-6 grid gap-4 lg:grid-cols-2" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="name">Product name</label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="NeoWarm Infant Incubator"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="id">Product ID (slug)</label>
            <input
              id="id"
              name="id"
              value={form.id}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="neo-warm-incubator"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="categoryId">Category</label>
            <select
              id="categoryId"
              name="categoryId"
              value={form.categoryId}
              onChange={handleChange}
              required
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="brandId">Company / Brand</label>
            <select
              id="brandId"
              name="brandId"
              value={form.brandId}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
            >
              <option value="">Select company</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="heroImage">Hero image URL</label>
            <input
              id="heroImage"
              name="heroImage"
              value={form.heroImage}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="https://..."
            />
          </div>

          <div className="space-y-2 lg:col-span-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="gallery">Gallery image URLs (comma-separated)</label>
            <input
              id="gallery"
              name="gallery"
              value={form.gallery}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="https://..., https://..."
            />
            <p className="text-xs text-gray-500">Separate multiple image URLs with commas</p>
          </div>

          <div className="space-y-2 lg:col-span-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="overview">Product overview / Description</label>
            <textarea
              id="overview"
              name="overview"
              value={form.overview}
              onChange={handleChange}
              rows="4"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="Detailed product description..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="priceHint">Price hint</label>
            <input
              id="priceHint"
              name="priceHint"
              value={form.priceHint}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="Request a quote"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-full bg-[#45C5BE] px-6 py-3 text-sm font-medium text-white shadow hover:bg-[#36aaa5] disabled:cursor-not-allowed disabled:bg-[#7fd8d3]"
              disabled={isSaving}
            >
              {isSaving ? 'Saving…' : editingId ? 'Update product' : 'Create product'}
            </button>
            {feedback && (
              <p className={`text-sm ${feedback.type === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>
                {feedback.message}
              </p>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Catalogue items</h2>
          <p className="text-sm text-gray-500">{products.length} product(s)</p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="px-4 py-3 font-medium text-gray-500">Category</th>
                <th className="px-4 py-3 font-medium text-gray-500">Brand</th>
                <th className="px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 font-medium text-gray-500">Price hint</th>
                <th className="px-4 py-3 font-medium text-gray-500" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500">
                    No products found. Add a product to get started.
                  </td>
                </tr>
              ) : (
                products.map((productItem) => (
                  <tr key={productItem.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{productItem.name}</td>
                    <td className="px-4 py-3 text-gray-600">{categoryMap[productItem.categoryId] ?? productItem.categoryId}</td>
                    <td className="px-4 py-3 text-gray-600">{brandMap[productItem.brandId] ?? productItem.brandId ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {productItem.status ?? 'active'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{productItem.priceHint ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-sm">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(productItem)}
                          className="text-[#136f6a] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(productItem.id)}
                          className="text-red-500 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Products;
