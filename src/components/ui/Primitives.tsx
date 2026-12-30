import React from 'react';

export const Surface: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${className}`}
  >
    {children}
  </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed select-none';
  const sizes = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-[13px]';
  const variants = {
    primary:
      'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] border border-[var(--accent)]',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--text-ink)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
    ghost:
      'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] border border-transparent',
    danger:
      'bg-[var(--sem-err-bg)] text-[var(--sem-err)] border border-[var(--border-hairline)] hover:border-[var(--sem-err)]'
  };
  return (
    <button type="button" className={`${base} ${sizes} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'ok' | 'err' | 'warn';
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => {
  const tones = {
    neutral: 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border-hairline)]',
    accent: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-transparent',
    ok: 'bg-[var(--sem-ok-bg)] text-[var(--sem-ok)] border-transparent',
    err: 'bg-[var(--sem-err-bg)] text-[var(--sem-err)] border-transparent',
    warn: 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn)] border-transparent'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const SectionTabs: React.FC<{
  items: Array<{ id: string; label: string; count?: number | string }>;
  activeId: string;
  onChange: (id: string) => void;
}> = ({ items, activeId, onChange }) => (
  <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] pb-px">
    {items.map((item) => {
      const active = item.id === activeId;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={`px-3 py-2 text-[13px] font-medium border-b-2 -mb-px transition-colors ${
            active
              ? 'border-[var(--accent)] text-[var(--accent-text)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-ink)]'
          }`}
        >
          {item.label}
          {item.count !== undefined && (
            <span className="ml-1.5 font-mono text-[11px] opacity-70">{item.count}</span>
          )}
        </button>
      );
    })}
  </div>
);
