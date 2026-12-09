import Link from "next/link";
import { QuestionCard } from "@/components/question-card";
import { Badge, Card, EmptyState, ResultBadge, billLabel, CardMore } from "@/components/ui";
import { SITE_NAME } from "@/lib/constants";
import { getBills, getMembers, getQuestions, getSessionSummaries } from "@/lib/data";

export default async function Home() {
  const [bills, questions, members, sessions] = await Promise.all([getBills(), getQuestions(), getMembers(), getSessionSummaries()]);
  const digested = sessions.filter((s) => s.digests.length > 0).slice(0, 2);
  const latestSession = bills[0]?.session?.label;
  const latestBills = bills.filter((b) => b.session?.label === latestSession).slice(0, 6);
  const latestQuestions = questions.slice(0, 5);

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-primary-soft px-6 py-10">
        <h1 className="text-3xl font-bold text-primary">{SITE_NAME}</h1>
        <p className="mt-3 max-w-2xl">
          相模原市議会で話し合われた<strong>議案</strong>と、議員の<strong>一般質問・代表質問</strong>
          を、わかりやすい言葉でまとめています。議員ごとに、どんな分野の質問が多いか、質問の中身がどうだったかも見られます。
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Link href="/bills" className="rounded-xl bg-surface p-4 hover:ring-2 hover:ring-primary">
            <div className="text-2xl font-bold">{bills.length}</div>
            <div className="text-sm text-muted">件の議案</div>
          </Link>
          <Link href="/questions" className="rounded-xl bg-surface p-4 hover:ring-2 hover:ring-primary">
            <div className="text-2xl font-bold">{questions.length}</div>
            <div className="text-sm text-muted">件の一般質問・代表質問</div>
          </Link>
          <Link href="/members" className="rounded-xl bg-surface p-4 hover:ring-2 hover:ring-primary">
            <div className="text-2xl font-bold">{members.filter((m) => m.is_current).length}</div>
            <div className="text-sm text-muted">人の議員</div>
          </Link>
        </div>
      </section>

      <section aria-labelledby="guide">
        <h2 id="guide" className="mb-1 text-xl font-bold">
          このサイトでできること
        </h2>
        <p className="mb-4 text-sm text-muted">知りたいことに合わせて、下のボタンから選んでください。画面の上のメニューからも同じページに行けます。</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDE.map((g) => (
            <li key={g.href}>
              <Link
                href={g.href}
                className="flex h-full flex-col rounded-xl border-2 border-border bg-surface p-4 transition hover:border-primary"
              >
                <span className="flex items-center gap-2 text-lg font-bold">
                  <span aria-hidden className="text-2xl">
                    {g.icon}
                  </span>
                  {g.title}
                </span>
                <span className="mt-1 flex-1 text-sm text-muted">{g.text}</span>
                <CardMore label={g.action} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {digested.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-bold">最近の会議のまとめ</h2>
            <Link href="/sessions" className="text-sm text-primary">
              すべて見る →
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {digested.map((s) => (
              <li key={s.id}>
                <Link href={`/sessions/${s.id}`} className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-primary">
                  <h3 className="font-bold">{s.label}のまとめ</h3>
                  <ul className="mt-2 space-y-1 text-sm text-muted">
                    {s.digests.map((d) => (
                      <li key={d.kind}>
                        {d.kind === "議案" ? "議案" : "質問"}：{d.headline}
                      </li>
                    ))}
                  </ul>
                  <CardMore />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">最新の議案{latestSession && <span className="ml-2 text-sm font-normal text-muted">{latestSession}</span>}</h2>
          <Link href="/bills" className="text-sm text-primary">
            すべて見る →
          </Link>
        </div>
        {latestBills.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {latestBills.map((b) => (
              <li key={b.id}>
                <Link href={`/bills/${b.id}`} className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-primary">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Badge tone={b.bill_kind === "市長提出" ? "neutral" : "primary"}>
                      {billLabel(b)}
                    </Badge>
                    <span className="ml-auto">
                      <ResultBadge result={b.result} />
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold">{b.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{b.summary}</p>
                  <CardMore />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">最近の一般質問・代表質問</h2>
          <Link href="/questions" className="text-sm text-primary">
            すべて見る →
          </Link>
        </div>
        {latestQuestions.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="space-y-3">
            {latestQuestions.map((q) => (
              <li key={q.id}>
                <QuestionCard q={q} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card>
        <h2 className="font-bold">一般質問・代表質問ってなに？</h2>
        <p className="mt-2 text-sm">
          一般質問は、議員が市の仕事全般について、市長や市の幹部に直接たずねる場です。議員が市民の声をもとに問題を指摘したり、新しい取り組みを提案したりします。
          代表質問は、会派（議員のグループ）を代表して、市長の施政方針や議案について質問するものです。
          どんなテーマを取り上げ、どんな答えを引き出したかを見ると、議員の活動がよくわかります。
        </p>
        <Link href="/about" className="mt-2 inline-block text-sm text-primary">
          評価のしかたについて →
        </Link>
      </Card>
    </div>
  );
}

/** トップページの「このサイトでできること」 */
const GUIDE = [
  {
    href: "/sessions",
    icon: "🗓️",
    title: "会議のまとめ",
    text: "会議ごとに、大事な議案と、議員の質問で話題になったことをまとめて読めます。まずはここがおすすめです。",
    action: "会議のまとめを見る",
  },
  {
    href: "/themes",
    icon: "🔍",
    title: "テーマ深掘り",
    text: "スケート場、リニア、学校、防災など、気になるテーマのこれまでの経緯と今の状況がわかります。",
    action: "テーマを選ぶ",
  },
  {
    href: "/bills",
    icon: "📄",
    title: "議案",
    text: "市議会で決めたこと（条例・予算など）を1件ずつ、わかりやすい言葉で説明しています。賛成多数・全会一致などの結果も見られます。",
    action: "議案をさがす",
  },
  {
    href: "/questions",
    icon: "🙋",
    title: "一般質問・代表質問",
    text: "議員が市にどんな質問をして、市がどう答えたかがわかります。分野や会議で絞りこめます。",
    action: "質問をさがす",
  },
  {
    href: "/members",
    icon: "👤",
    title: "議員",
    text: "議員ひとりひとりの、よく質問する分野・質問の回数・議長経験などがわかります。",
    action: "議員を見る",
  },
  {
    href: "/about",
    icon: "ℹ️",
    title: "このサイトについて",
    text: "このサイトの作り方や、質問の評価のしかた、注意点を説明しています。",
    action: "説明を読む",
  },
];
