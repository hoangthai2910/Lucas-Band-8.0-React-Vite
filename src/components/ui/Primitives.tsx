import React from 'react';

export const Surface: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] surface-elevated ${className}`}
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
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-xl transition-all duration-150 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed select-none';
  const sizes = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-[13px]';
  const variants = {
    primary:
      'bg-gradient-to-b from-[var(--accent-2)] to-[var(--accent)] text-white hover:brightness-105 border border-[var(--accent)] shadow-[0_3px_12px_-3px_rgba(14,90,84,0.42),inset_0_1px_0_rgba(255,255,255,0.22)]',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--text-ink)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] shadow-[0_2px_0_var(--border-hairline)]',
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
    accent: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/15',
    ok: 'bg-[var(--sem-ok-bg)] text-[var(--sem-ok)] border-[var(--sem-ok)]/15',
    err: 'bg-[var(--sem-err-bg)] text-[var(--sem-err)] border-[var(--sem-err)]/15',
    warn: 'bg-[var(--sem-warn-bg)] text-[var(--sem-warn)] border-[var(--sem-warn)]/15'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${tones[tone]} ${className}`}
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
  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[var(--bg-subtle)]/85 border border-[var(--border-hairline)]">
    {items.map((item) => {
      const active = item.id === activeId;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[13px] font-medium transition-all duration-150 ${
            active
              ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-semibold shadow-[0_1px_3px_rgba(42,34,22,0.08),0_0_0_1px_var(--border-hairline)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
          }`}
        >
          {item.label}
          {item.count !== undefined && (
            <span
              className={`font-mono text-[10.5px] px-1.5 py-0.5 rounded-full tabular-nums ${
                active ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]' : 'bg-[var(--bg-surface)]/70 opacity-85'
              }`}
            >
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
