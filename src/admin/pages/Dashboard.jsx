import { useMemo } from 'react';
import DataCard from '../components/DataCard';
import useFirestoreCollection from '../../hooks/useFirestoreCollection';
import { fallbackProducts } from '../../data/fallbackCatalog';

const Dashboard = () => {
  const { data: products = fallbackProducts } = useFirestoreCollection('products', fallbackProducts);
  const { data: inventory = [] } = useFirestoreCollection('inventory', [], {
    orderBy: ['sku', 'asc'],
  });
  const { data: orders = [] } = useFirestoreCollection('orders', [], {
    orderBy: ['createdAt', 'desc'],
  });

  const metrics = useMemo(() => {
    const lowStock = inventory.filter((item) => {
      const onHand = Number(item.onHand ?? 0);
      const reorderPoint = Number(item.reorderPoint ?? 0);
      return reorderPoint > 0 && onHand <= reorderPoint;
    }).length;

    const openOrders = orders.filter((order) => order.status !== 'fulfilled' && order.status !== 'cancelled').length;

    return {
      products: products.length,
      stockItems: inventory.length,
      lowStock,
      openOrders,
    };
  }, [inventory, orders, products]);

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Snapshot</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DataCard label="Products in catalogue" value={metrics.products} helper="Total active SKUs" />
          <DataCard label="Inventory records" value={metrics.stockItems} helper="Unique stock tracked" />
          <DataCard label="Low stock alerts" value={metrics.lowStock} helper="Items at or below reorder" />
          <DataCard label="Open orders" value={metrics.openOrders} helper="Awaiting fulfillment" />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Latest orders</h3>
            <p className="text-sm text-gray-500">Recent activity across all channels</p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-500">Order</th>
                <th className="px-4 py-3 font-medium text-gray-500">Customer</th>
                <th className="px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 font-medium text-gray-500">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-sm text-gray-500">
                    No orders yet. As soon as orders sync in, they will appear here.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{order.orderNumber ?? order.id}</td>
                    <td className="px-4 py-3 text-gray-600">{order.customerName ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {order.status ?? 'pending'}
                      </span>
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
      </section>
    </div>
  );
};

export default Dashboard;

