// ページの文章を受け取り、ふりがなをつけて返す（「ふりがな：つける」を選んだときに画面から呼ばれる）
import { getMembers } from "@/lib/data";
import { addRuby } from "@/lib/furigana";

/** 1回に受け付ける量（使いすぎを防ぐ） */
const MAX_TEXTS = 400;
const MAX_CHARS = 80_000;

export async function POST(request: Request) {
  let texts: unknown;
  try {
    ({ texts } = await request.json());
  } catch {
    return Response.json({ error: "JSON で送ってください" }, { status: 400 });
  }
  if (!Array.isArray(texts) || texts.length > MAX_TEXTS || texts.some((t) => typeof t !== "string")) {
    return Response.json({ error: `texts は ${MAX_TEXTS} 件までの文字列の配列にしてください` }, { status: 400 });
  }
  if ((texts as string[]).reduce((n, t) => n + t.length, 0) > MAX_CHARS) {
    return Response.json({ error: "文字数が多すぎます" }, { status: 413 });
  }
  const names = (await getMembers())
    .filter((m) => m.kana)
    .map((m) => ({ name: m.name, kana: m.kana as string }));
  const results = await addRuby(texts as string[], names);
  return Response.json({ results });
}
