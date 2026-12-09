"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FIELDS } from "@/lib/constants";
import type { Bill } from "@/lib/types";
import { FilterBox, FilterField, selectClass } from "./filter-box";
import { Badge, FieldTag, ResultBadge, billLabel, CardMore } from "./ui";

type Kind = "すべて" | "市長提出" | "議員提出";

export function BillList({ bills }: { bills: Bill[] }) {
  const [kind, setKind] = useState<Kind>("すべて");
  const [field, setField] = useState("");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => [...new Set(bills.map((b) => b.category).filter(Boolean))] as string[], [bills]);

  const filtered = bills.filter(
    (b) =>
      (kind === "すべて" || b.bill_kind === kind) &&
      (!field || b.fields.includes(field as (typeof FIELDS)[number])) &&
      (!category || b.category === category) &&
      (!query || `${b.title}${b.summary ?? ""}`.includes(query)),
  );

  // 会議ごとにまとめる（新しい順）
  const groups = new Map<string, Bill[]>();
  for (const b of filtered) {
    const key = b.session?.label ?? `${b.year}年`;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }

  return (
    <div>
      <FilterBox
        count={filtered.length}
        canReset={Boolean(kind !== "すべて" || field || category || query)}
        onReset={() => {
          setKind("すべて");
          setField("");
          setCategory("");
          setQuery("");
        }}
      >
        <FilterField label="出した人">
          <select className={selectClass} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
            <option value="すべて">すべて</option>
            <option value="市長提出">市長が出した議案</option>
            <option value="議員提出">議員が出した議案</option>
          </select>
        </FilterField>
        <FilterField label="分野">
          <select className={selectClass} value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">すべての分野</option>
            {FIELDS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </FilterField>
        <FilterField label="議案の種類">
          <select className={selectClass} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">すべての種類</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FilterField>
        <FilterField label="言葉でさがす" wide>
          <input
            type="search"
            placeholder="例: 給食、使用料、スケート"
            className={`${selectClass} px-3`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </FilterField>
      </FilterBox>

      {filtered.length === 0 && <p className="text-sm text-muted">条件に合う議案はありません。</p>}

      <div className="space-y-8">
        {[...groups.entries()].map(([label, list]) => (
          <section key={label}>
            <h2 className="mb-3 text-lg font-bold">{label}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/bills/${b.id}`}
                    className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition hover:border-primary"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge tone={b.bill_kind === "市長提出" ? "neutral" : "primary"}>
                        {billLabel(b)}
                      </Badge>
                      {b.category && <Badge>{b.category}</Badge>}
                      <span className="ml-auto">
                        <ResultBadge result={b.result} />
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold">{b.title}</h3>
                    <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted">{b.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {b.fields.map((f) => (
                        <FieldTag key={f} field={f} />
                      ))}
                    </div>
                    <CardMore />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
