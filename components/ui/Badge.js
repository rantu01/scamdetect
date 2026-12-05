const tones = {
  low: 'badge-low',
  mid: 'badge-mid',
  high: 'badge-high',
  neutral: '',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return <span className={`badge ${tones[tone] || ''} ${className}`}>{children}</span>;
}
