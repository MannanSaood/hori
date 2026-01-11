import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import useFirestoreCollection from '../../hooks/useFirestoreCollection';
import { db } from '../../firebase/client';

const emptyInventoryForm = {
  sku: '',
  onHand: '',
  reserved: '',
  reorderPoint: '',
};

const Inventory = () => {
  const { data: inventory = [] } = useFirestoreCollection('inventory', [], {
    orderBy: ['sku', 'asc'],
  });

  const [form, setForm] = useState(emptyInventoryForm);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.sku.trim()) {
      setFeedback({ type: 'error', message: 'SKU is required.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const payload = {
        sku: form.sku.trim().toUpperCase(),
        onHand: Number(form.onHand ?? 0),
        reserved: Number(form.reserved ?? 0),
        reorderPoint: Number(form.reorderPoint ?? 0),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'inventory', payload.sku), payload, { merge: true });
      setFeedback({ type: 'success', message: 'Inventory updated.' });
      setForm(emptyInventoryForm);
    } catch (error) {
      console.error('Failed to save inventory', error);
      setFeedback({ type: 'error', message: 'Could not update inventory.' });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (feedback) {
      const timeout = setTimeout(() => setFeedback(null), 4000);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [feedback]);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Adjust inventory</h2>
        <p className="text-sm text-gray-500">Log stock received or corrections to keep visibility accurate.</p>

        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="sku" className="text-sm font-medium text-gray-700">SKU</label>
            <input
              id="sku"
              name="sku"
              value={form.sku}
              onChange={handleChange}
              required
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 uppercase focus:border-[#45C5BE] focus:outline-none"
              placeholder="SKU-001"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="onHand" className="text-sm font-medium text-gray-700">On hand</label>
            <input
              id="onHand"
              name="onHand"
              type="number"
              value={form.onHand}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="150"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="reserved" className="text-sm font-medium text-gray-700">Reserved</label>
            <input
              id="reserved"
              name="reserved"
              type="number"
              value={form.reserved}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="10"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="reorderPoint" className="text-sm font-medium text-gray-700">Reorder point</label>
            <input
              id="reorderPoint"
              name="reorderPoint"
              type="number"
              value={form.reorderPoint}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              placeholder="40"
            />
          </div>
          <div className="md:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-full bg-[#45C5BE] px-6 py-3 text-sm font-medium text-white shadow hover:bg-[#36aaa5] disabled:cursor-not-allowed disabled:bg-[#7fd8d3]"
              disabled={isSaving}
            >
              {isSaving ? 'Saving…' : 'Record adjustment'}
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
          <h2 className="text-lg font-semibold text-slate-900">Stock ledger</h2>
          <p className="text-sm text-gray-500">{inventory.length} SKU(s)</p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-500">SKU</th>
                <th className="px-4 py-3 font-medium text-gray-500">On hand</th>
                <th className="px-4 py-3 font-medium text-gray-500">Reserved</th>
                <th className="px-4 py-3 font-medium text-gray-500">Available</th>
                <th className="px-4 py-3 font-medium text-gray-500">Reorder pt.</th>
                <th className="px-4 py-3 font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500">
                    No inventory records yet. Log your first adjustment above.
                  </td>
                </tr>
              ) : (
                inventory.map((item) => {
                  const onHand = Number(item.onHand ?? 0);
                  const reserved = Number(item.reserved ?? 0);
                  const reorderPoint = Number(item.reorderPoint ?? 0);
                  const available = onHand - reserved;
                  const needsReorder = reorderPoint > 0 && available <= reorderPoint;

                  return (
                    <tr key={item.sku}>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.sku}</td>
                      <td className="px-4 py-3 text-gray-600">{onHand}</td>
                      <td className="px-4 py-3 text-gray-600">{reserved}</td>
                      <td className="px-4 py-3 text-gray-600">{available}</td>
                      <td className="px-4 py-3 text-gray-600">{reorderPoint}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                            needsReorder
                              ? 'bg-red-100 text-red-600'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {needsReorder ? 'Reorder' : 'Healthy'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Inventory;

