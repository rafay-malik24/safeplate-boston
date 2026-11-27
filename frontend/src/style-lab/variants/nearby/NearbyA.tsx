/** Nearby A · Split Ledger: T08 staggered list, T06 hover lift, T09 chip pop. */
import { PreviewShell } from "../../../components/PreviewShell";
import { BottomSheet } from "../../../components/BottomSheet";
import { LazyMap } from "../../../components/LazyMap";
import { Stagger, StaggerItem } from "../../../components/motion";
import { useIsDesktop } from "../../../lib/useMedia";
import { display, displayStyle } from "../shared";
import { countText, FilterChips, LocateButton, MapCredit, NearbyRow, useNearby } from "./common";

export default function NearbyA() {
  const desktop = useIsDesktop();
  const s = useNearby();
  const list = (
    <Stagger as="ul" key={s.filter} className="flex flex-col gap-2" aria-label="Nearby restaurants (same results as the map)">
      {s.items.map((e) => (
        <StaggerItem as="li" key={e.licenseNo}>
          <NearbyRow e={e} selected={s.selected === e.licenseNo} onSelect={() => s.setSelected(e.licenseNo)} />
        </StaggerItem>
      ))}
    </Stagger>
  );
  const status = (
    <p role="status" className="text-sm text-muted">
      {countText(s.items.length)}
    </p>
  );

  return (
    <PreviewShell footer={false}>
      {desktop ? (
        <div className="grid h-[calc(100dvh-4rem)] grid-cols-[minmax(380px,38%)_1fr]">
          <section aria-labelledby="nA-h" className="flex min-h-0 flex-col border-r border-line bg-bg">
            <div className="flex flex-col gap-4 border-b border-line px-6 pb-4 pt-6">
              <div className="flex items-start justify-between gap-3">
                <h1 id="nA-h" className={`${display} text-4xl`} style={displayStyle}>Nearby</h1>
                <LocateButton />
              </div>
              {status}
              <FilterChips value={s.filter} onChange={s.setFilter} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-surface-2 p-4" data-lenis-prevent>
              {list}
              <MapCredit />
            </div>
          </section>
          <LazyMap className="h-full" items={s.items} center={s.center} selected={s.selected} onSelect={s.setSelected} />
        </div>
      ) : (
        <div className="relative h-[calc(100dvh-4rem)] overflow-hidden">
          <h1 className="sr-only">Nearby</h1>
          <LazyMap className="h-full" items={s.items} center={s.center} selected={s.selected} onSelect={s.setSelected} />
          <div className="absolute right-3 top-3 z-[450]">
            <LocateButton compact className="size-12 px-0 shadow-lg" />
          </div>
          <BottomSheet title="Nearby restaurants" summary={<div className="flex flex-col gap-2">{status}<FilterChips value={s.filter} onChange={s.setFilter} /></div>}>
            {list}
            <MapCredit />
          </BottomSheet>
        </div>
      )}
    </PreviewShell>
  );
}
