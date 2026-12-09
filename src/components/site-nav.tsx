"use client";

// 画面上部のメニュー。今いるページのボタンに色をつけ、どこを見ているかがわかるようにする。
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

export const NAV = [
  { href: "/", label: "トップ" },
  { href: "/sessions", label: "会議のまとめ" },
  { href: "/themes", label: "テーマ深掘り" },
  { href: "/bills", label: "議案" },
  { href: "/questions", label: "一般質問・代表質問" },
  { href: "/members", label: "議員" },
  { href: "/legislation", label: "議員立法" },
  { href: "/about", label: "このサイトについて" },
];

export function SiteNav() {
  // 今いるページはブラウザで決まるので、それまでは色なしのメニューを出しておく
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="メニュー">
      <ul className="flex flex-wrap gap-1.5">
        {NAV.map((n) => {
          const active = pathname !== null && (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href));
          return (
            <li key={n.href} className="shrink-0">
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface hover:border-primary hover:text-primary"
                }`}
              >
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
