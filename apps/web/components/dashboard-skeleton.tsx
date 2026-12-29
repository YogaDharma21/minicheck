import { BrandMark } from "@/components/zen-icons"

const ROW_WIDTHS = [140, 184, 112, 160, 128]

export function DashboardSkeletonContent() {
  return (
    <main className="zen-wrap" aria-label="Loading">
      <div className="dest-tabs overflow-hidden">
        <span className="skel-bar w-[52px]" />
        <span className="skel-bar w-[38px]" />
        <span className="skel-bar w-[44px]" />
      </div>
      <div className="anchor-row">
        <span className="skel-bar h-[26px] w-[128px]" />
        <span className="skel-bar w-[42px]" />
      </div>
      <div className="hairline" aria-hidden="true" />
      {ROW_WIDTHS.map((width) => (
        <div className="skel-row" key={width}>
          <span className="skel-sq" />
          <span className="skel-bar" style={{ width }} />
        </div>
      ))}
    </main>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="zen-shell">
      <header className="web-hdr">
        <BrandMark />
      </header>
      <DashboardSkeletonContent />
    </div>
  )
}
