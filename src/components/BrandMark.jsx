export default function BrandMark({ size = 'md', gold = false, glow = false, className = '' }) {
  return (
    <span className={`wordmark size-${size} ${gold ? 'gold' : ''} ${glow ? 'glow' : ''} ${className}`}>
      LAFENICE
    </span>
  );
}
