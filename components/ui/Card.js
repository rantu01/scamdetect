export function Card({ children, className = '', as: Tag = 'div', ...props }) {
  return (
    <Tag className={`panel ${className}`} {...props}>
      {children}
    </Tag>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>;
}
