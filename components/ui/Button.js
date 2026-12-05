import Link from 'next/link';

const variants = {
  primary: 'btn-primary',
  outline: 'btn-outline',
  quiet: 'btn-quiet',
};

export function Button({ children, variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button type={type} className={`btn ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({ children, href, variant = 'primary', className = '', ...props }) {
  return (
    <Link href={href} className={`btn ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </Link>
  );
}
