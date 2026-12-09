"use client";

// 一覧ページの「しぼりこみ・ならべかえ」欄。各選択欄に見出しをつけ、何をするところかがわかるようにする。
import type { ReactNode } from "react";

export function FilterBox({
  children,
  count,
  unit = "件",
  canReset,
  onReset,
}: {
  children: ReactNode;
  count: number;
  unit?: string;
  canReset: boolean;
  onReset: () => void;
}) {
  return (
    <section aria-label="しぼりこみ・ならべかえ" className="mb-6 rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">しぼりこみ・ならべかえ</h2>
        <p className="text-xs text-muted">条件を選ぶと、すぐ下の一覧が変わります</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">{children}</div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p className="text-sm" aria-live="polite">
          <span className="text-lg font-bold">{count}</span>
          {unit} 見つかりました
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={!canReset}
          className="rounded-full border border-border px-3 py-1 text-xs font-medium transition enabled:hover:border-primary enabled:hover:text-primary disabled:opacity-40"
        >
          ↺ 条件をもとに戻す
        </button>
      </div>
    </section>
  );
}

/** 見出しつきの選択欄・入力欄 */
export function FilterField({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 text-xs font-medium text-muted ${wide ? "col-span-2 sm:min-w-56 sm:flex-1" : ""}`}>
      {label}
      {children}
    </label>
  );
}

/** 選択欄の見た目（どの一覧でも同じにする） */
export const selectClass = "w-full rounded-lg border border-border bg-surface px-2 py-2 text-sm text-foreground";
