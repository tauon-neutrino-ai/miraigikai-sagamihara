// ふりがな（ルビ）をつける処理。サーバーで kuromoji を使って読みを調べる。
// 議員名は自動だと読みを誤りやすいので、議員名簿の読み（kana）を優先する。
import path from "node:path";
import kuromoji from "kuromoji";

/** [表示する文字, ふりがな（いらなければ null）] の並び */
export type RubySegment = [string, string | null];

type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;
let tokenizerPromise: Promise<Tokenizer> | undefined;

function getTokenizer(): Promise<Tokenizer> {
  tokenizerPromise ??= new Promise((resolve, reject) => {
    kuromoji
      .builder({ dicPath: path.join(process.cwd(), "node_modules/kuromoji/dict") })
      .build((err, tokenizer) => (err ? reject(err) : resolve(tokenizer)));
  });
  return tokenizerPromise;
}

const KANJI = /[一-鿿々〆ヶ]/;

function toHiragana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/**
 * 「行う / おこなう」→ [["行", "おこな"], ["う", null]] のように、
 * 前後の送りがなをふりがなから外す。
 */
function splitOkurigana(surface: string, reading: string): RubySegment[] {
  let head = 0;
  while (head < surface.length && !KANJI.test(surface[head]) && surface[head] === reading[head]) head++;
  let tail = 0;
  while (
    tail < surface.length - head &&
    !KANJI.test(surface[surface.length - 1 - tail]) &&
    surface[surface.length - 1 - tail] === reading[reading.length - 1 - tail]
  )
    tail++;
  const core = surface.slice(head, surface.length - tail);
  const coreReading = reading.slice(head, reading.length - tail);
  const out: RubySegment[] = [];
  if (head) out.push([surface.slice(0, head), null]);
  out.push([core, coreReading && coreReading !== core ? coreReading : null]);
  if (tail) out.push([surface.slice(surface.length - tail), null]);
  return out;
}

function rubyForPlainText(tokenizer: Tokenizer, text: string): RubySegment[] {
  const out: RubySegment[] = [];
  for (const t of tokenizer.tokenize(text)) {
    const surface = t.surface_form;
    if (!KANJI.test(surface) || !t.reading || t.reading === "*") {
      out.push([surface, null]);
      continue;
    }
    // 「8年度」の「8」のような、読みに含まれない数字や英字はふりがなの外に出す
    const lead = surface.match(/^[0-9０-９A-Za-zＡ-Ｚａ-ｚ.,．，]+/)?.[0] ?? "";
    if (lead) out.push([lead, null]);
    out.push(...splitOkurigana(surface.slice(lead.length), toHiragana(t.reading)));
  }
  return out;
}

export type KnownName = { name: string; kana: string };

/** 辞書にない言葉や、相模原の地名で読みを誤りやすいもの */
const FIXED_READINGS: KnownName[] = [
  { name: "令和", kana: "れいわ" },
  { name: "淵野辺", kana: "ふちのべ" },
  { name: "麻溝", kana: "あさみぞ" },
  { name: "上溝", kana: "かみみぞ" },
  { name: "下溝", kana: "しもみぞ" },
  { name: "鳥屋", kana: "とや" },
  { name: "津久井", kana: "つくい" },
  { name: "藤野", kana: "ふじの" },
  { name: "城山", kana: "しろやま" },
  { name: "相武台", kana: "そうぶだい" },
  { name: "小原", kana: "おばら" },
  { name: "古淵", kana: "こぶち" },
  { name: "矢部", kana: "やべ" },
  { name: "田名", kana: "たな" },
  { name: "大島", kana: "おおしま" },
  { name: "磯部", kana: "いそべ" },
  { name: "新磯野", kana: "しんいその" },
  { name: "補給廠", kana: "ほきゅうしょう" },
  { name: "議提議案", kana: "ぎていぎあん" },
];

/** 文中の議員名を見つけるための正規表現（「秋本仁」「秋本　仁」のどちらにも合う） */
function namePattern(names: KnownName[]): RegExp | null {
  const parts = names
    .filter((n) => n.name.length >= 2)
    .sort((a, b) => b.name.length - a.name.length)
    .map((n) => [...n.name].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[ 　]?"));
  return parts.length ? new RegExp(parts.join("|"), "g") : null;
}

/** 複数の文章に、まとめてふりがなをつける */
export async function addRuby(texts: string[], names: KnownName[]): Promise<RubySegment[][]> {
  const tokenizer = await getTokenizer();
  const known = [...FIXED_READINGS, ...names];
  const pattern = namePattern(known);
  const kanaOf = new Map(known.map((n) => [n.name, n.kana]));
  return texts.map((text) => {
    if (!KANJI.test(text)) return [[text, null]];
    const out: RubySegment[] = [];
    let last = 0;
    for (const m of pattern ? text.matchAll(pattern) : []) {
      if (m.index > last) out.push(...rubyForPlainText(tokenizer, text.slice(last, m.index)));
      const kana = kanaOf.get(m[0].replace(/[ 　]/g, ""));
      out.push([m[0], kana ? kana.replace(/[ 　]/g, " ").trim() : null]);
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(...rubyForPlainText(tokenizer, text.slice(last)));
    return out;
  });
}
