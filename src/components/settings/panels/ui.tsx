// 设置面板共用呈现原语与 antd 玻璃主题：色值一律取自 tokens.css 变量，面板内不再写一次性色值
import type { ReactNode } from 'react';
import { theme as antdTheme } from 'antd';
import type { ThemeConfig } from 'antd';

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

let cachedTheme: ThemeConfig | null = null;

// antd 的主题色板需要真实色值（CSS 变量无法参与派生），故在首次渲染时从 :root 读取令牌
export function glassTheme(): ThemeConfig {
  if (cachedTheme) return cachedTheme;
  const accent = cssVar('--accent');
  const danger = cssVar('--danger');
  const fg = cssVar('--fg');
  const fgMuted = cssVar('--fg-muted');
  const fgFaint = cssVar('--fg-faint');

  cachedTheme = {
    algorithm: antdTheme.darkAlgorithm,
    token: {
      colorPrimary: accent,
      colorInfo: accent,
      colorLink: accent,
      colorError: danger,
      colorText: fg,
      colorTextHeading: fg,
      colorTextLabel: fgMuted,
      colorTextSecondary: fgMuted,
      colorTextTertiary: fgFaint,
      colorTextQuaternary: fgFaint,
      colorTextPlaceholder: fgFaint,
      colorTextDisabled: fgFaint,
      colorIcon: fgMuted,
      colorIconHover: fg,
      colorBgContainer: 'var(--glass-bg)',
      colorBgElevated: 'var(--glass-bg-strong)',
      colorBgLayout: 'transparent',
      colorBgSpotlight: 'var(--glass-bg-strong)',
      colorBorder: 'var(--glass-border)',
      colorBorderSecondary: 'var(--glass-border-soft)',
      colorSplit: 'var(--glass-border-soft)',
      colorFillSecondary: 'var(--glass-bg-hover)',
      colorFillTertiary: 'var(--glass-bg)',
      colorFillQuaternary: 'var(--glass-bg)',
      controlOutline: 'var(--accent-weak)',
      controlItemBgActive: 'var(--accent-weak)',
      controlItemBgHover: 'var(--glass-bg-hover)',
      borderRadius: 10,
      borderRadiusSM: 8,
      borderRadiusLG: 14,
      controlHeight: 34,
      controlHeightSM: 28,
      controlHeightLG: 40,
      fontSize: 13,
      boxShadow: 'var(--glass-shadow-sm)',
      boxShadowSecondary: 'var(--glass-shadow)',
    },
    components: {
      Menu: {
        itemBg: 'transparent',
        itemColor: 'var(--fg-muted)',
        itemHoverBg: 'var(--glass-bg-hover)',
        itemHoverColor: 'var(--fg)',
        itemSelectedBg: 'var(--accent-weak)',
        itemSelectedColor: 'var(--fg)',
        itemActiveBg: 'var(--glass-bg-hover)',
        itemBorderRadius: 9,
        itemHeight: 34,
        itemMarginBlock: 2,
        itemMarginInline: 4,
        activeBarBorderWidth: 0,
        subMenuItemBg: 'transparent',
        groupTitleColor: 'var(--fg-faint)',
      },
      Modal: {
        contentBg: 'var(--glass-bg-strong)',
        headerBg: 'transparent',
        footerBg: 'transparent',
        titleColor: 'var(--fg)',
      },
      Form: {
        labelColor: 'var(--fg-muted)',
        labelFontSize: 12,
        itemMarginBottom: 14,
        verticalLabelPadding: '0 0 6px',
      },
      Input: {
        hoverBorderColor: 'var(--glass-border)',
        activeBorderColor: 'var(--accent)',
        activeShadow: '0 0 0 2px var(--accent-weak)',
        hoverBg: 'var(--glass-bg-hover)',
        activeBg: 'var(--glass-bg)',
        paddingInline: 10,
        paddingBlock: 6,
      },
      InputNumber: {
        hoverBorderColor: 'var(--glass-border)',
        activeBorderColor: 'var(--accent)',
        activeShadow: '0 0 0 2px var(--accent-weak)',
        hoverBg: 'var(--glass-bg-hover)',
        activeBg: 'var(--glass-bg)',
        paddingInline: 10,
        paddingBlock: 6,
      },
      Select: {
        selectorBg: 'var(--glass-bg)',
        optionSelectedBg: 'var(--accent-weak)',
        optionSelectedColor: 'var(--fg)',
        optionActiveBg: 'var(--glass-bg-hover)',
        hoverBorderColor: 'var(--glass-border)',
        activeBorderColor: 'var(--accent)',
        activeOutlineColor: 'var(--accent-weak)',
      },
      Switch: {
        trackHeight: 22,
        trackMinWidth: 40,
        handleSize: 18,
      },
      Button: {
        defaultBg: 'var(--glass-bg)',
        defaultColor: 'var(--fg)',
        defaultBorderColor: 'var(--glass-border-soft)',
        defaultHoverBg: 'var(--glass-bg-hover)',
        defaultHoverColor: 'var(--fg)',
        defaultHoverBorderColor: 'var(--glass-border)',
        defaultActiveBg: 'var(--glass-bg-hover)',
        defaultActiveColor: 'var(--fg)',
        defaultActiveBorderColor: 'var(--glass-border)',
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
        dangerColor: 'var(--danger)',
      },
    },
  };
  return cachedTheme;
}

export function Pane({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[760px] space-y-5 fg ${className}`}>{children}</div>;
}

export function Section({
  title,
  desc,
  children,
  className = '',
}: {
  title?: ReactNode;
  desc?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {title != null && <div className="mb-2 text-[13px] font-semibold leading-5 fg">{title}</div>}
      {desc != null && <div className="mb-2 text-xs leading-5 fg-muted">{desc}</div>}
      {children != null && <div className="space-y-3">{children}</div>}
    </section>
  );
}

export function Group({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`glass-soft divide-y divide-[color:var(--glass-border-soft)] overflow-hidden rounded-xl ${className}`}>
      {children}
    </div>
  );
}

export function Row({
  label,
  desc,
  children,
  className = '',
}: {
  label: ReactNode;
  desc?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-h-[52px] items-center justify-between gap-4 px-4 py-3.5 ${className}`}>
      <div className="min-w-0">
        <div className="text-[13px] leading-5 fg">{label}</div>
        {desc != null && <div className="mt-0.5 text-xs leading-4 fg-faint">{desc}</div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
}

export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mb-1.5 text-xs fg-muted ${className}`}>{children}</div>;
}

export function Hint({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs leading-5 fg-faint ${className}`}>{children}</p>;
}

export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';

export const swatch = `h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-[color:var(--glass-border-soft)] bg-transparent p-1 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

export const itemCard = 'glass-soft rounded-xl px-3.5 py-2.5';


/* ===== 自绘玻璃控件（替换 antd 原生控件的观感）===== */
export function Toggle({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)] ${
        checked ? 'border-transparent bg-[color:var(--accent)]' : 'border-[color:var(--glass-border)] bg-[color:var(--glass-bg)]'
      }`}
    >
      <span
        className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-all duration-200 ${
          checked ? 'left-[22px]' : 'left-[2px]'
        }`}
      />
    </button>
  );
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex shrink-0 rounded-lg border border-[color:var(--glass-border-soft)] bg-[color:var(--glass-bg)] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--accent)] ${
            o.value === value ? 'bg-[color:var(--accent)] font-medium text-[#14121f]' : 'fg-muted hover:text-[color:var(--fg)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function GlassBtn({
  children,
  onClick,
  variant = 'ghost',
  disabled = false,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'ghost' | 'primary' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const base =
    'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';
  const skin =
    variant === 'primary'
      ? 'border border-transparent bg-[color:var(--accent)] font-semibold text-[#14121f] hover:brightness-110'
      : variant === 'danger'
        ? 'border border-[color:var(--glass-border-soft)] text-[color:var(--danger)] hover:bg-[color:var(--danger)]/12'
        : 'border border-[color:var(--glass-border-soft)] bg-[color:var(--glass-bg)] hover:border-[color:var(--glass-border)] hover:bg-[color:var(--glass-bg-hover)]';
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${base} ${skin} ${className}`}>
      {children}
    </button>
  );
}
