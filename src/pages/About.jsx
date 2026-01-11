import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';

const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-3xl shadow-sm border border-gray-100 ${className}`}>
      {children}
    </div>
  );

Card.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
};
  
  const AboutUs = () => {
  const stats = [
    { label: 'Years in healthcare', value: '12+' },
    { label: 'Hospitals served', value: '230' },
    { label: 'SKUs in catalogue', value: '1.8k' },
    { label: 'Regions covered', value: '14' },
  ];

  const pillars = [
    {
      title: 'Clinical partnership',
      description:
        'We co-create with clinicians to ensure every device we source solves a real-world challenge inside operating rooms and critical care units.',
    },
    {
      title: 'Regulatory stewardship',
      description:
        'Our specialists help you navigate CDSCO, CE, and US FDA pathways, providing documentation and audits on demand.',
    },
    {
      title: 'Lifecycle support',
      description:
        'From installation to biomedical engineering maintenance, we back every product with training and responsive service SLAs.',
    },
  ];

  const milestones = [
    { year: '2013', detail: 'Hori Healthcare is founded with a focus on surgical sutures.' },
    { year: '2016', detail: 'Expanded into respiratory and homecare devices with nationwide logistics.' },
    { year: '2019', detail: 'Set up in-house biomedical engineering desk for preventive maintenance.' },
    { year: '2023', detail: 'Launched digital catalogue platform with live inventory visibility.' },
  ];
  
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
      <section className="grid gap-10 md:grid-cols-[3fr,2fr] md:items-center">
        <div className="space-y-6">
          <p className="text-sm uppercase tracking-[0.3em] text-[#136f6a]">About Hori Healthcare</p>
          <h1 className="text-4xl font-bold text-gray-900">
            Precision medical equipment, delivered with partnership.
          </h1>
          <p className="text-lg leading-relaxed text-gray-600">
            We are a team of clinicians, biomedical engineers, and supply-chain strategists united by a simple belief:
            hospitals deserve technology partners, not just distributors. Over the past decade we have curated a catalogue
            that meets the rigours of tertiary care centres while remaining accessible to emerging hospitals.
          </p>
          <div className="flex flex-wrap gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="flex min-w-[120px] flex-col rounded-2xl bg-white px-5 py-4 shadow-sm">
                <span className="text-2xl font-semibold text-[#136f6a]">{stat.value}</span>
                <span className="mt-1 text-sm text-gray-500">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
        <Card className="overflow-hidden">
          <div className="bg-gray-100 h-72 flex items-center justify-center">
            <span className="text-gray-500">Team photo coming soon</span>
          </div>
        </Card>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        {pillars.map((pillar) => (
          <Card key={pillar.title} className="p-6 space-y-3">
            <h2 className="text-xl font-semibold text-gray-900">{pillar.title}</h2>
            <p className="text-sm leading-relaxed text-gray-600">{pillar.description}</p>
          </Card>
        ))}
      </section>

      <section className="mt-16 rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-900">Milestones</h2>
        <div className="mt-6 space-y-4">
          {milestones.map((milestone) => (
            <div key={milestone.year} className="flex flex-col gap-2 border-l-2 border-[#45C5BE] pl-4">
              <span className="text-sm font-medium uppercase tracking-[0.2em] text-[#136f6a]">
                {milestone.year}
              </span>
              <p className="text-base text-gray-700">{milestone.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-10 md:grid-cols-[2fr,3fr] md:items-center">
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-gray-900">How we partner with hospitals</h2>
          <ul className="space-y-3 text-sm text-gray-600">
            <li>• Requirement mapping workshops with department heads</li>
            <li>• Tailored product shortlists backed by regulatory documents</li>
            <li>• Vendor-managed inventory planning and rollout</li>
            <li>• Training and maintenance programs for biomedical teams</li>
          </ul>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-full bg-[#45C5BE] px-6 py-3 text-sm font-medium text-white shadow hover:bg-[#36aaa5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45C5BE]"
          >
            Schedule a capability call
            <span aria-hidden>→</span>
          </Link>
        </div>
        <Card className="p-8">
          <h3 className="text-lg font-semibold text-gray-900">Certifications & Alliances</h3>
          <ul className="mt-4 space-y-2 text-sm text-gray-600">
            <li>• ISO 13485 compliant supply operations</li>
            <li>• Preferred channel partner for ResMed and Tuoren in South India</li>
            <li>• Member, Association of Healthcare Providers (India)</li>
          </ul>
        </Card>
      </section>
      </div>
    );
  };
  
  export default AboutUs;