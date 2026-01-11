import PropTypes from 'prop-types';

const DataCard = ({ label, value, helper }) => (
  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
    {helper ? <p className="mt-1 text-xs text-gray-400">{helper}</p> : null}
  </div>
);

DataCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  helper: PropTypes.string,
};

export default DataCard;

