import { useState } from 'react';

const initialFormState = {
  name: '',
  email: '',
  organisation: '',
  message: '',
};

const Contact = () => {
  const [formValues, setFormValues] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error

  const validate = () => {
    const nextErrors = {};
    if (!formValues.name.trim()) nextErrors.name = 'Please tell us who we should speak with.';
    if (!formValues.email.trim()) {
      nextErrors.email = 'An email address lets us share the brochure instantly.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formValues.message.trim()) {
      nextErrors.message = 'Share a bit about your requirement so we can assign the right specialist.';
    }
    return nextErrors;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setStatus('submitting');

    // Placeholder async submission. Replace with Firebase/Formspree/etc.
    setTimeout(() => {
      setStatus('success');
      setFormValues(initialFormState);
    }, 900);
  };

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr,0.9fr]">
        {/* Contact Form Section */}
        <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
            Start a conversation
          </h2>
          <p className="mb-6 text-sm text-gray-600">
            Tell us about the equipment or category you are exploring. Our team replies within one business day.
          </p>
          
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Contact name*
              </label>
              <input 
                id="name"
                name="name"
                type="text" 
                placeholder="e.g. Dr. Priya Sharma"
                value={formValues.name}
                onChange={handleChange}
                className={`mt-1 w-full rounded-xl border px-4 py-3 focus:border-[#45C5BE] focus:outline-none ${errors.name ? 'border-red-400' : 'border-gray-200'}`}
              />
              {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2">
            <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Work email*
                </label>
              <input 
                  id="email"
                  name="email"
                type="email" 
                  placeholder="you@hospital.com"
                  value={formValues.email}
                  onChange={handleChange}
                  className={`mt-1 w-full rounded-xl border px-4 py-3 focus:border-[#45C5BE] focus:outline-none ${errors.email ? 'border-red-400' : 'border-gray-200'}`}
                />
                {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="organisation" className="block text-sm font-medium text-gray-700">
                  Hospital / organisation
                </label>
                <input 
                  id="organisation"
                  name="organisation"
                  type="text" 
                  placeholder="Hospital name"
                  value={formValues.organisation}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-3 focus:border-[#45C5BE] focus:outline-none"
              />
              </div>
            </div>
            
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700">
                Requirements*
              </label>
              <textarea 
                id="message"
                name="message"
                placeholder="Share the product categories, expected volumes, and timelines."
                rows="6"
                value={formValues.message}
                onChange={handleChange}
                className={`mt-1 w-full rounded-xl border px-4 py-3 focus:border-[#45C5BE] focus:outline-none ${errors.message ? 'border-red-400' : 'border-gray-200'}`}
              ></textarea>
              {errors.message && <p className="mt-1 text-sm text-red-500">{errors.message}</p>}
            </div>
            
            <button 
              type="submit"
              disabled={status === 'submitting'}
              className="w-full rounded-full bg-[#45C5BE] px-6 py-3 text-base font-medium text-white shadow transition hover:bg-[#36aaa5] disabled:cursor-not-allowed disabled:bg-[#7fd8d3]"
            >
              {status === 'submitting' ? 'Sending...' : 'Send message'}
            </button>

            {status === 'success' && (
              <p className="text-sm text-green-600">
                Thanks for reaching out! Our team will contact you shortly.
              </p>
            )}
            {status === 'error' && (
              <p className="text-sm text-red-500">
                Something went wrong while sending your enquiry. Please try again or call us directly.
              </p>
            )}
          </form>
        </div>

        {/* Contact & Payment Info */}
        <div className="space-y-8">
          <div className="rounded-3xl border border-gray-200 bg-[#f7fffe] p-8 shadow-sm">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Talk to our sales desk</h2>
            <ul className="space-y-4 text-sm text-gray-600">
              <li>
                <strong className="text-gray-800">Address:</strong> # 175, Seppings Road, 2nd Floor above Ambika TVS Motors, Shivaji Nagar, Bangalore-560001
              </li>
              <li>
                <strong className="text-gray-800">Email:</strong> contact@hori.com
              </li>
              <li>
                <strong className="text-gray-800">Phone:</strong> +91 81231 68118
              </li>
              <li>
                <strong className="text-gray-800">Business hours:</strong> Monday to Friday, 9:00 AM – 6:00 PM IST
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment options</h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-44 w-44 rounded-2xl bg-gray-200 flex items-center justify-center">
                <span className="text-xs text-gray-400">QR Code</span>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <p>We accept bank transfers and UPI payments. Mention your purchase order number in the remarks.</p>
            <div>
                  <p className="font-medium text-gray-800">Bank transfer</p>
                  <p>Bank: HDFC Bank • IFSC: HDFC0001234</p>
                  <p>Account: Hori Healthcare Pvt Ltd • A/C No: 50200345678901</p>
                  </div>
                <div>
                  <p className="font-medium text-gray-800">UPI handles</p>
                  <p>horihealthcare@hdfcbank</p>
                  <p>hori.sales@upi</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Contact;