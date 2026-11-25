// 市議会の公開情報と Supabase の中身を比べ、取り込みが必要なものを表示する（読むだけ。AI も使わない）。
//   npm run check:updates
// Supabase に問い合わせるので、Free プランの「1週間アクセスがないと一時停止」の対策も兼ねる。
import "dotenv/config";
import { db, must } from "./lib/db";
import { listCouncils, listSchedules, scheduleDate } from "./lib/kaigiroku";
import { fetchText, normalizeName, normalizeSessionName, parseArgs, SITE_BASE, stripTags, toHankaku, yearFromLabel } from "./lib/util";

const SITE_URL = "https://miraigikai-sagamihara.vercel.app/";
const BILLS_CURRENT = `${SITE_BASE}/doc/2013120900011/`;
const RESULTS_CURRENT = `${SITE_BASE}/doc/2013120900035/`;
const MEMBERS_LIST = `${SITE_BASE}/doc/2013122400014/`;
const NEWS_DAYS = Number(parseArgs().days ?? 7); // 新着を何日前まで表示するか（--days=14）

const todo: string[] = [];

/** 「議案第137号～146号（条例）」→ { kind: 市長提出, numbers: [137..146] } */
function billNumbers(text: string): { kind: string; numbers: number[] } | null {
  const t = toHankaku(text).replace(/\s/g, "");
  const m = t.match(/^(議提議案|委員会提出議案|議案)第(\d+)号(?:[～〜~-]第?(\d+)号)?/);
  if (!m) return null;
  const kind = m[1] === "議提議案" ? "議員提出" : m[1] === "委員会提出議案" ? "委員会提出" : "市長提出";
  const from = Number(m[2]);
  const to = m[3] ? Number(m[3]) : from;
  return { kind, numbers: Array.from({ length: to - from + 1 }, (_, i) => from + i) };
}

async function checkSite() {
  try {
    const res = await fetch(SITE_URL);
    console.log(`サイト: ${res.status === 200 ? "表示できました" : `応答 ${res.status}`}`);
    if (res.status !== 200) todo.push(`サイト（${SITE_URL}）が応答 ${res.status} を返しました`);
  } catch (e) {
    todo.push(`サイトを開けませんでした: ${(e as Error).message}`);
  }
}

async function checkDb() {
  const s = await db.from("sessions").select("id", { count: "exact", head: true });
  if (s.error) {
    todo.push(`Supabase に接続できません（一時停止されている可能性。Supabase の画面から再開してください）: ${s.error.message}`);
    return false;
  }
  console.log(`Supabase: 接続できました（会議 ${s.count} 件）`);
  return true;
}

async function checkQuestions() {
  const sessions = must(await db.from("sessions").select("id, kaigiroku_council_id"), "sessions");
  const linked = new Map(sessions.filter((s) => s.kaigiroku_council_id).map((s) => [s.kaigiroku_council_id as number, s.id as number]));
  const councils = (await listCouncils()).filter((c) => c.type_path === "本会議/定例会");
  for (const c of councils) {
    const year = yearFromLabel(c.name) ?? c.view_year;
    const schedules = await listSchedules(c.council_id);
    const first = schedules[0] ? scheduleDate(year, schedules[0].name) : null;
    if (!first || first.slice(0, 7) < "2023-05") continue;
    const sessionId = linked.get(c.council_id);
    const label = c.name.replace(/\s+/g, " ");
    if (!sessionId) {
      todo.push(`一般質問: ${label} の会議録が公開されています（未取り込み）→ npm run ingest:questions -- --council=${c.council_id}`);
      continue;
    }
    const q = await db.from("general_questions").select("id", { count: "exact", head: true }).eq("session_id", sessionId);
    if (!q.count && schedules.length > 1)
      todo.push(`一般質問: ${label} の質問が0件です → npm run ingest:questions -- --council=${c.council_id}`);
  }
}

async function checkBills() {
  const html = await fetchText(BILLS_CURRENT);
  const links = [...html.matchAll(/<a [^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => stripTags(m[2]).replace(/\[PDF[^\]]*\]/, "").trim());
  const name = links.map((t) => normalizeSessionName(t)).find(Boolean) ?? "最新の会議";
  const yearMatch = html.match(/file_contents\/(\d{4})_gian/);
  const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
  for (const text of links) {
    const b = billNumbers(text);
    if (!b) continue;
    const have = must(
      await db.from("bills").select("number").eq("year", year).eq("bill_kind", b.kind).in("number", b.numbers),
      "bills",
    );
    if (have.length < b.numbers.length)
      todo.push(`議案: ${year} ${name} ${text} のうち ${b.numbers.length - have.length} 件が未取り込み → npm run ingest:bills -- --since=${year} --latest`);
  }
}

async function checkResults() {
  const pending = must(
    await db.from("bills").select("year, number, sessions(name)").is("result", null).gte("year", new Date().getFullYear() - 1),
    "pending bills",
  ) as unknown as { year: number; number: number; sessions: { name: string } | null }[];
  if (!pending.length) return;
  const html = await fetchText(RESULTS_CURRENT);
  const resultLinks = [...html.matchAll(/<a [^>]*href="[^"]+\.pdf"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => stripTags(m[1]));
  const bySession = new Map<string, number>();
  for (const p of pending) {
    const key = `${p.year} ${p.sessions?.name ?? "（会議不明）"}`;
    bySession.set(key, (bySession.get(key) ?? 0) + 1);
  }
  for (const [key, n] of bySession) {
    const sessionName = key.split(" ")[1];
    const published = resultLinks.some((t) => t.includes("審議結果") && normalizeSessionName(t) === sessionName);
    if (published) todo.push(`審議結果: ${key} の審議結果が公開されています（結果のない議案 ${n} 件）→ npm run ingest:bills -- --since=${key.split(" ")[0]} --only=results`);
    else console.log(`  （参考）${key}: 結果のない議案 ${n} 件（審議結果はまだ公開されていません）`);
  }
}

async function checkMembers() {
  const text = stripTags(await fetchText(MEMBERS_LIST)).replace(/\s/g, "");
  const current = must(await db.from("members").select("name").eq("is_current", true), "members");
  const gone = current.filter((m) => !text.includes(normalizeName(m.name)));
  if (gone.length) todo.push(`議員: 名簿にいない議員がいます（${gone.map((m) => m.name).join("、")}）→ npm run ingest:members`);
}

async function listNews() {
  const html = await fetchText(`${SITE_BASE}/`);
  const since = new Date(Date.now() - NEWS_DAYS * 86_400_000).toISOString().slice(0, 10);
  const items = [...html.matchAll(/<a [^>]*href="(\/doc\/\d+\/)"[^>]*>([^<]+)<\/a>(?:\s|<[^>]+>|（)*(\d{4})年(\d{1,2})月(\d{1,2})日/g)]
    .map((m) => ({ date: `${m[3]}-${m[4].padStart(2, "0")}-${m[5].padStart(2, "0")}`, title: m[2].trim(), url: SITE_BASE + m[1] }))
    .filter((x) => x.date >= since);
  console.log(`\n市議会HPの新着（${NEWS_DAYS}日以内）:`);
  if (!items.length) console.log("  なし");
  for (const x of items) console.log(`  ${x.date} ${x.title} ${x.url}`);
}

async function main() {
  await checkSite();
  if (await checkDb()) {
    for (const [what, f] of [["一般質問", checkQuestions], ["議案", checkBills], ["審議結果", checkResults], ["議員", checkMembers]] as const) {
      try {
        await f();
      } catch (e) {
        todo.push(`${what}の確認中にエラー: ${(e as Error).message}`);
      }
    }
  }
  await listNews().catch((e) => console.log(`新着の確認中にエラー: ${(e as Error).message}`));
  console.log(`\n取り込みが必要なもの: ${todo.length ? "" : "なし"}`);
  for (const t of todo) console.log(`- ${t}`);
}

main();
