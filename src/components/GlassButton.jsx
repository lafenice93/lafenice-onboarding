export default function GlassButton({ variant = 'default', icon = null, children, className = '', ...rest }) {
  return (
    <button className={`gbtn ${variant} ${className}`} {...rest}>
      {icon}
      <span>{children}</span>
    </button>
  );
}
