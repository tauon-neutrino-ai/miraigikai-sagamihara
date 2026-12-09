"use client";

// 画面上部のメニュー。押しやすい大きさのボタンに、何が見られるかの一言を添える。
// 今いるページのボタンには色をつける。
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

export const NAV = [
  { href: "/", icon: "🏠", label: "トップ", desc: "最新の動き" },
  { href: "/sessions", icon: "🗓️", label: "会議のまとめ", desc: "会議ごとの要点" },
  { href: "/themes", icon: "🔍", label: "話題別の経緯", desc: "スケート場など" },
  { href: "/bills", icon: "📄", label: "議案", desc: "市議会の決定" },
  { href: "/questions", icon: "🙋", label: "一般質問・代表質問", desc: "質問と市の答え" },
  { href: "/members", icon: "👤", label: "議員", desc: "一人ひとりの活動" },
  { href: "/legislation", icon: "✍️", label: "議員立法", desc: "議員が作った条例" },
  { href: "/about", icon: "ℹ️", label: "このサイトについて", desc: "作り方・評価" },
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
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {NAV.map((n) => {
          const active = pathname !== null && (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href));
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-full items-center gap-2 rounded-xl border-2 px-2.5 py-2 transition sm:gap-2.5 sm:px-3 sm:py-2.5 ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface hover:border-primary hover:bg-primary-soft"
                }`}
              >
                <span aria-hidden className="text-xl leading-none sm:text-2xl">
                  {n.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-bold sm:text-base">{n.label}</span>
                  <span className={`block text-xs leading-snug ${active ? "text-white/85" : "text-muted"}`}>{n.desc}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
