"use client";

// 画面上部の「表示の設定」: ふりがなをつける／つけない、文章の量（かんたん／くわしい）を切り替える。
// 選んだ設定はこのブラウザに保存し、次に開いたときも同じ表示にする（読み込み時の反映は layout の小さなスクリプトで行う）。
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Mode = "easy" | "detail";
type Segment = [string, string | null];

const STORAGE = { mode: "mirai-mode", furigana: "mirai-furigana" } as const;

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 保存できない環境（プライベートモードなど）では、そのページの表示だけ切り替える
  }
}


// ---- ふりがなの付け外し -------------------------------------------------

const KANJI = /[一-鿿々]/;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "RT", "RP", "NOSCRIPT", "TITLE"]);
const cache = new Map<string, Segment[]>();

/** 元の文字（React が持っているテキスト）→ ふりがな付きで表示している要素 */
const shown = new Map<Text, { original: string; el: HTMLElement }>();

/** React がまだ引き継いでいない（読みこみ途中の）部分があったか */
let pendingHydration = false;

/** React が引き継ぎ済みの要素には "__reactFiber$..." という印がつく。印がない要素の文字は、まだ触らない */
function isHydrated(el: Element): boolean {
  for (const key in el) if (key.startsWith("__reactFiber$")) return true;
  return false;
}

function collectTextNodes(root: Node): Text[] {
  const out: Text[] = [];
  pendingHydration = false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (!p || SKIP_TAGS.has(p.tagName) || p.closest("[data-furigana-gen],[data-no-furigana]")) return NodeFilter.FILTER_REJECT;
      if (shown.has(node as Text) || !KANJI.test(node.nodeValue ?? "")) return NodeFilter.FILTER_REJECT;
      if (!isHydrated(p)) {
        pendingHydration = true;
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) out.push(walker.currentNode as Text);
  return out;
}

async function fetchRuby(texts: string[]): Promise<void> {
  const todo = [...new Set(texts)].filter((t) => !cache.has(t));
  // サーバーの上限に合わせて小分けに送る
  for (let i = 0; i < todo.length; ) {
    const batch: string[] = [];
    let chars = 0;
    while (i < todo.length && batch.length < 300 && chars + todo[i].length < 60_000) {
      chars += todo[i].length;
      batch.push(todo[i++]);
    }
    if (batch.length === 0) batch.push(todo[i++].slice(0, 60_000));
    const res = await fetch("/api/furigana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: batch }),
    });
    if (!res.ok) throw new Error(`ふりがなを取得できませんでした（${res.status}）`);
    const { results } = (await res.json()) as { results: Segment[][] };
    batch.forEach((t, k) => cache.set(t, results[k]));
  }
}

function render(node: Text) {
  const original = node.nodeValue ?? "";
  const segs = cache.get(original);
  if (!segs || !node.isConnected || !segs.some(([, r]) => r)) return;
  const span = document.createElement("span");
  span.dataset.furiganaGen = "";
  for (const [text, reading] of segs) {
    if (!reading) {
      span.append(text);
      continue;
    }
    const ruby = document.createElement("ruby");
    const rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.append(text, rt);
    span.append(ruby);
  }
  // 元のテキストは消さずに空にしておく（React があとで書き換えても壊れないように）
  node.nodeValue = "";
  node.after(span);
  shown.set(node, { original, el: span });
}

/** まだふりがなのない文章を探す。見つかれば、ふりがなをつける関数を返す */
function prepareFurigana(root: Node): (() => Promise<void>) | null {
  const nodes = collectTextNodes(root);
  if (nodes.length === 0) return null;
  return async () => {
    await fetchRuby(nodes.map((n) => n.nodeValue ?? ""));
    for (const n of nodes) render(n);
  };
}

function removeFurigana() {
  for (const [node, { original, el }] of shown) {
    if (node.nodeValue === "") node.nodeValue = original;
    el.remove();
  }
  shown.clear();
}

// ---- 画面 ----------------------------------------------------------------

function Toggle<T extends string>({
  label,
  help,
  value,
  options,
  onChange,
}: {
  label: string;
  help: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-xs font-bold">{label}</span>
      <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-full border border-primary">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`px-3 py-1 text-xs font-medium transition ${
              value === o.value ? "bg-primary text-white" : "bg-surface text-primary hover:bg-primary-soft"
            }`}
          >
            {value === o.value ? "✓ " : ""}
            {o.label}
          </button>
        ))}
      </div>
      <span className="text-xs text-muted">{help}</span>
    </div>
  );
}

// 設定は <html data-mode / data-furigana> に持たせ、変わったらイベントで知らせる
const EVENT = "mirai-display-settings";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

function setSetting(name: "mode" | "furigana", value: string) {
  document.documentElement.dataset[name] = value;
  save(name === "mode" ? STORAGE.mode : STORAGE.furigana, value);
  window.dispatchEvent(new Event(EVENT));
}

export function DisplaySettings() {
  // サーバーでは既定値（くわしい・ふりがなOFF）で描き、ブラウザでは保存済みの設定を使う
  const mode = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.mode === "easy" ? "easy" : "detail") as Mode,
    () => "detail" as Mode,
  );
  const furigana = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.furigana === "on",
    () => false,
  );
  const [status, setStatus] = useState<"" | "loading" | "error">("");
  const observer = useRef<MutationObserver | null>(null);

  useEffect(() => {
    if (!furigana) {
      observer.current?.disconnect();
      removeFurigana();
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let retries = 0;
    const run = () => {
      const job = prepareFurigana(document.body);
      // まだ React が引き継いでいない部分があれば、少しあとにもう一度（最大30回＝約15秒）
      if (pendingHydration && retries < 30) {
        retries++;
        clearTimeout(timer);
        timer = setTimeout(run, 500);
      }
      if (!job) return;
      setStatus("loading");
      job()
        .then(() => setStatus(""))
        .catch(() => setStatus("error"));
    };
    // ページの読みこみが終わってから始める（React が画面を引き継ぐ前に文字を変えると、表示がくずれるため）
    const start = () => {
      timer = setTimeout(run, 100);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    // ページを移動したり、絞り込みで一覧が変わったりしたら、新しい文章にもふりがなをつける
    observer.current = new MutationObserver((mutations) => {
      let changed = false;
      for (const m of mutations) {
        // 設定バー自身の表示の変化（「つけています…」など）は無視する
        const target = m.target instanceof Element ? m.target : m.target.parentElement;
        if (target?.closest("[data-no-furigana]")) continue;
        if (m.type === "characterData") {
          const node = m.target as Text;
          const entry = shown.get(node);
          if (entry && node.nodeValue !== "") {
            entry.el.remove();
            shown.delete(node);
            changed = true;
          }
          continue;
        }
        for (const n of m.removedNodes) {
          const entry = n.nodeType === Node.TEXT_NODE ? shown.get(n as Text) : undefined;
          if (entry) {
            entry.el.remove();
            shown.delete(n as Text);
          }
        }
        for (const n of m.addedNodes) {
          if (!(n instanceof HTMLElement && n.dataset.furiganaGen !== undefined)) changed = true;
        }
      }
      if (changed) {
        retries = 0;
        clearTimeout(timer);
        timer = setTimeout(run, 250);
      }
    });
    observer.current.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", start);
      observer.current?.disconnect();
    };
  }, [furigana]);

  return (
    <div className="border-b border-border bg-primary-soft/60" data-no-furigana>
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
        <Toggle
          label="ふりがな"
          help={
            status === "loading"
              ? "ふりがなをつけています…"
              : status === "error"
                ? "ふりがなをつけられませんでした。時間をおいてもう一度お試しください"
                : "漢字に読みがなをつけます（自動のため、まちがうことがあります）"
          }
          value={furigana ? "on" : "off"}
          options={[
            { value: "off", label: "つけない" },
            { value: "on", label: "つける" },
          ]}
          onChange={(v) => {
            if (v === "off") setStatus("");
            setSetting("furigana", v);
          }}
        />
        <Toggle
          label="文章の量"
          help={mode === "easy" ? "大事なところだけを表示しています" : "点数の内訳や経緯なども、すべて表示しています"}
          value={mode}
          options={[
            { value: "easy", label: "かんたん" },
            { value: "detail", label: "くわしい" },
          ]}
          onChange={(v) => setSetting("mode", v)}
        />
      </div>
    </div>
  );
}

/** 読み込み直後に保存済みの設定を反映する（表示のちらつきを防ぐ）。layout の <head> に埋め込む */
export const DISPLAY_SETTINGS_BOOT = `try{var d=document.documentElement;d.dataset.mode=localStorage.getItem("${STORAGE.mode}")==="easy"?"easy":"detail";d.dataset.furigana=localStorage.getItem("${STORAGE.furigana}")==="on"?"on":"off"}catch(e){}`;
