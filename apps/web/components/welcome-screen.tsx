"use client"

import { SignInButton, SignUpButton } from "@clerk/nextjs"
import { BrandMark, CheckIcon } from "@/components/zen-icons"

interface WelcomeScreenProps {
  mode: "online" | "local"
  onEnter?: () => void
}

const PREVIEW_ROWS = [
  { name: "House and Car Keys", done: true },
  { name: "Wallet and Transit Card", done: true },
  { name: "Smartphone and Earbuds", done: true },
  { name: "Work ID and Office Badge", done: false },
]

export function WelcomeScreen({ mode, onEnter }: WelcomeScreenProps) {
  return (
    <div className="zen-shell">
      <header className="web-hdr">
        <BrandMark />
      </header>

      <main className="welcome-grid">
        <div className="w-copy">
          <h1 className="w-title">Leave with a clear head.</h1>
          <p className="w-sub">
            Simple daily checklists for campus, work, and travel.
          </p>
          <div className="w-actions">
            {mode === "online" ? (
              <>
                <SignInButton mode="modal">
                  <button type="button" className="zen-btn btn-primary">
                    Log in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button type="button" className="zen-btn text-link">
                    Create account
                  </button>
                </SignUpButton>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="zen-btn btn-primary"
                  onClick={onEnter}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="zen-btn text-link"
                  onClick={onEnter}
                >
                  Create account
                </button>
              </>
            )}
          </div>
        </div>

        <section className="preview-well" aria-label="Work preview">
          <div className="preview-top">
            <span className="preview-label">Work</span>
            <span className="preview-num">3 / 4</span>
          </div>
          <div className="hairline mb-2" aria-hidden="true">
            <div className="hairline-fill" style={{ width: "75%" }} />
          </div>
          {PREVIEW_ROWS.map((item) => (
            <div
              key={item.name}
              className={item.done ? "preview-row done" : "preview-row"}
            >
              <span
                className={item.done ? "chk done" : "chk"}
                aria-hidden="true"
              >
                {item.done ? <CheckIcon className="zen-ico-xs" /> : null}
              </span>
              <span>{item.name}</span>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
