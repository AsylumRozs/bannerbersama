import { useState, type KeyboardEvent } from 'react';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import type { PillarKey } from '@/src/types/siteContent';
import { cn } from '@/src/lib/cn';

/**
 * Clean single-focus tabbed layout synced with admin-editable Tujuan, Misi, and Nilai Utama content.
 */
export function CampaignPillars() {
  const { pillars } = useSiteContent();
  const tabs = pillars.tabs;
  const [activeKey, setActiveKey] = useState<PillarKey>('tujuan');
  const activeTab = tabs.find((t) => t.key === activeKey) ?? tabs[0];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const idx = tabs.findIndex((t) => t.key === activeKey);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveKey(tabs[(idx + 1) % tabs.length].key);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveKey(tabs[(idx - 1 + tabs.length) % tabs.length].key);
    }
  }

  return (
    <div className="border-t border-border pt-12 space-y-8">
      {/* Header + clean pill switcher */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            {pillars.kicker}
          </p>
          <p className="text-[15px] text-secondary max-w-[46ch]">{activeTab.summary}</p>
        </div>

        <div
          role="tablist"
          aria-label="Tujuan, Misi, dan Nilai Utama"
          onKeyDown={handleKeyDown}
          className="inline-flex items-center gap-1 rounded-full bg-surface-muted p-1 w-fit max-w-full overflow-x-auto"
        >
          {tabs.map((tab) => {
            const isActive = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`pillar-tab-${tab.key}`}
                aria-selected={isActive}
                aria-controls={`pillar-panel-${tab.key}`}
                onClick={() => setActiveKey(tab.key)}
                className={cn(
                  'min-h-[40px] rounded-full px-5 text-[12px] font-semibold uppercase tracking-[0.07em] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  isActive
                    ? 'bg-foreground text-inverse'
                    : 'text-secondary hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Single-focus scannable 2x2 hairline grid */}
      <div
        role="tabpanel"
        id={`pillar-panel-${activeTab.key}`}
        aria-labelledby={`pillar-tab-${activeTab.key}`}
        key={activeTab.key}
        className="arc-enter grid grid-cols-1 md:grid-cols-2 border-t border-border"
      >
        {activeTab.items.map((item, index) => (
          <div
            key={`${activeTab.key}-${item.number}-${index}`}
            className={cn(
              'py-6 md:py-7 border-b border-border flex items-start gap-5',
              index % 2 === 0 ? 'md:pr-10' : 'md:pl-10 md:border-l md:border-border',
            )}
          >
            <span className="font-mono text-xs font-medium tabular-nums text-accent pt-1.5 shrink-0">
              {item.number}
            </span>
            <div className="space-y-1.5">
              <h3 className="font-display text-[22px] font-bold uppercase leading-[1.08] tracking-[0.005em] text-foreground">
                {item.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-secondary max-w-[44ch]">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
