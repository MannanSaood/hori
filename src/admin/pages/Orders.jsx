import { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import useFirestoreCollection from '../../hooks/useFirestoreCollection';
import { db } from '../../firebase/client';

const statusOptions = ['new', 'processing', 'fulfilled', 'cancelled'];

const Orders = () => {
  const { data: orders = [] } = useFirestoreCollection('orders', [], {
    orderBy: ['createdAt', 'desc'],
  });

  const [updating, setUpdating] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleStatusChange = async (orderId, status) => {
    setUpdating(orderId);
    setFeedback(null);

    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        statusUpdatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'success', message: 'Status updated.' });
    } catch (error) {
      console.error('Failed to update order status', error);
      setFeedback({ type: 'error', message: 'Could not update order status.' });
    } finally {
      setUpdating(null);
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Orders</h2>
          <p className="text-sm text-gray-500">Track fulfilment progress across orders.</p>
        </div>
        {feedback && (
          <p className={`text-sm ${feedback.type === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>
            {feedback.message}
          </p>
        )}
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-500">Order</th>
              <th className="px-4 py-3 font-medium text-gray-500">Customer</th>
              <th className="px-4 py-3 font-medium text-gray-500">Items</th>
              <th className="px-4 py-3 font-medium text-gray-500">Status</th>
              <th className="px-4 py-3 font-medium text-gray-500">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-gray-500">
                  Orders will appear here as soon as they are created.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{order.orderNumber ?? order.id}</td>
                  <td className="px-4 py-3 text-gray-600">{order.customerName ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{order.lineItems?.length ?? 0}</td>
                  <td className="px-4 py-3">
                    <select
                      className="rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-[#45C5BE] focus:outline-none"
                      value={order.status ?? 'new'}
                      onChange={(event) => handleStatusChange(order.id, event.target.value)}
                      disabled={updating === order.id}
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {order.currency ? `${order.currency} ${order.total}` : order.total ?? '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Orders;

