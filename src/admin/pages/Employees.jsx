import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/client';
import useFirestoreCollection from '../../hooks/useFirestoreCollection';
import { Users, Calendar, Building2, FileText, CheckCircle2 } from 'lucide-react';

const Employees = () => {
    const [formData, setFormData] = useState({
        hospitalName: '',
        employeeName: '',
        reasonForVisit: '',
        outcome: '',
        visitDate: new Date().toISOString().split('T')[0],
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState('');

    const { data: visits = [] } = useFirestoreCollection('employeeVisits', [], {
        orderBy: ['visitDate', 'desc'],
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitMessage('');

        try {
            await addDoc(collection(db, 'employeeVisits'), {
                ...formData,
                createdAt: serverTimestamp(),
            });

            setSubmitMessage('Visit logged successfully!');
            setFormData({
                hospitalName: '',
                employeeName: '',
                reasonForVisit: '',
                outcome: '',
                visitDate: new Date().toISOString().split('T')[0],
            });

            setTimeout(() => setSubmitMessage(''), 3000);
        } catch (error) {
            console.error('Error adding visit:', error);
            setSubmitMessage('Error logging visit. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-slate-900">Employee Visits</h2>
                <p className="mt-1 text-sm text-gray-500">Track ground operations team hospital visits</p>
            </div>

            {/* Visit Form */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-slate-900">Log New Visit</h3>
                    <p className="text-sm text-gray-500">Record details of hospital visits by team members</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid gap-6 md:grid-cols-2">
                        {/* Hospital Name */}
                        <div>
                            <label htmlFor="hospitalName" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Building2 className="h-4 w-4 text-[#136f6a]" />
                                Hospital Name
                            </label>
                            <input
                                type="text"
                                id="hospitalName"
                                name="hospitalName"
                                value={formData.hospitalName}
                                onChange={handleChange}
                                required
                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#136f6a] focus:outline-none focus:ring-2 focus:ring-[#136f6a]/20"
                                placeholder="Enter hospital name"
                            />
                        </div>

                        {/* Employee Name */}
                        <div>
                            <label htmlFor="employeeName" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Users className="h-4 w-4 text-[#136f6a]" />
                                Employee Name
                            </label>
                            <input
                                type="text"
                                id="employeeName"
                                name="employeeName"
                                value={formData.employeeName}
                                onChange={handleChange}
                                required
                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#136f6a] focus:outline-none focus:ring-2 focus:ring-[#136f6a]/20"
                                placeholder="Enter employee name"
                            />
                        </div>

                        {/* Visit Date */}
                        <div>
                            <label htmlFor="visitDate" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Calendar className="h-4 w-4 text-[#136f6a]" />
                                Visit Date
                            </label>
                            <input
                                type="date"
                                id="visitDate"
                                name="visitDate"
                                value={formData.visitDate}
                                onChange={handleChange}
                                required
                                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#136f6a] focus:outline-none focus:ring-2 focus:ring-[#136f6a]/20"
                            />
                        </div>
                    </div>

                    {/* Reason for Visit */}
                    <div>
                        <label htmlFor="reasonForVisit" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <FileText className="h-4 w-4 text-[#136f6a]" />
                            Work / Reason for Visit
                        </label>
                        <textarea
                            id="reasonForVisit"
                            name="reasonForVisit"
                            value={formData.reasonForVisit}
                            onChange={handleChange}
                            required
                            rows={3}
                            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#136f6a] focus:outline-none focus:ring-2 focus:ring-[#136f6a]/20"
                            placeholder="Describe the purpose of the visit"
                        />
                    </div>

                    {/* Outcome */}
                    <div>
                        <label htmlFor="outcome" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <CheckCircle2 className="h-4 w-4 text-[#136f6a]" />
                            Outcome of Visit
                        </label>
                        <textarea
                            id="outcome"
                            name="outcome"
                            value={formData.outcome}
                            onChange={handleChange}
                            required
                            rows={3}
                            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#136f6a] focus:outline-none focus:ring-2 focus:ring-[#136f6a]/20"
                            placeholder="Describe the outcome or results"
                        />
                    </div>

                    {/* Submit Button */}
                    <div className="flex items-center gap-4">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-xl bg-gradient-to-r from-[#0F3D3B] to-[#197C72] px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:shadow-md disabled:opacity-50"
                        >
                            {isSubmitting ? 'Logging Visit...' : 'Log Visit'}
                        </button>
                        {submitMessage && (
                            <span className={`text-sm ${submitMessage.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
                                {submitMessage}
                            </span>
                        )}
                    </div>
                </form>
            </section>

            {/* Visits Table */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6">
                    <h3 className="text-lg font-semibold text-slate-900">Visit History</h3>
                    <p className="text-sm text-gray-500">All logged employee visits</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-4 py-3 font-medium text-gray-500">Date</th>
                                <th className="px-4 py-3 font-medium text-gray-500">Hospital</th>
                                <th className="px-4 py-3 font-medium text-gray-500">Employee</th>
                                <th className="px-4 py-3 font-medium text-gray-500">Reason</th>
                                <th className="px-4 py-3 font-medium text-gray-500">Outcome</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {visits.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                                        No visits logged yet. Add your first visit using the form above.
                                    </td>
                                </tr>
                            ) : (
                                visits.map((visit) => (
                                    <tr key={visit.id} className="hover:bg-slate-50">
                                        <td className="px-4 py-3 text-gray-900">{formatDate(visit.visitDate)}</td>
                                        <td className="px-4 py-3 font-medium text-slate-900">{visit.hospitalName}</td>
                                        <td className="px-4 py-3 text-gray-600">{visit.employeeName}</td>
                                        <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={visit.reasonForVisit}>
                                            {visit.reasonForVisit}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={visit.outcome}>
                                            {visit.outcome}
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

export default Employees;
