// A vision-language model as a judge of presentation (docs/bench.md §5): what a program cannot check of a
// picture — is it the thing asked for, is it in the style of its neighbours. It answers a checklist of yes/no
// questions about labelled images, each with a reason, and never decides behaviour (the engine's state does).
// Any OpenAI-compatible endpoint that takes images serves: BENCH_JUDGE_URL, BENCH_JUDGE_KEY, BENCH_JUDGE_MODEL.

import type { Basis, Check } from './task.ts'

export interface JudgeQuestion {
  id: string
  /** A question whose answer "yes" is a pass. */
  ask: string
  basis: Basis
}

export interface JudgeInput {
  /** What was asked of the agent, as the agent was told it. */
  brief: string
  /** Labelled pictures: the submission, and what it is held against (references, neighbours). */
  images: { label: string; png: Buffer }[]
  rubric: JudgeQuestion[]
}

export interface JudgeAnswer { id: string; pass: boolean; why: string }
export interface JudgeVerdict { model: string; answers: JudgeAnswer[]; raw?: string }
export interface Judge { name: string; judge(i: JudgeInput): Promise<JudgeVerdict> }

export const JUDGE_SYSTEM = [
  'You review pixel art and screenshots of a 2D role-playing game for a benchmark. You are shown labelled images and a checklist.',
  'Answer every checklist item with pass true or false and one short reason that names what you see. Judge only what the images show.',
  'Be strict: when you cannot tell, the answer is false. A reference image shows the intended style and scale, not the only right answer.',
  'Reply with JSON only: {"answers":[{"id":"<item id>","pass":true|false,"why":"<one sentence>"}]}',
].join('\n')

export const judgeUser = (i: JudgeInput): string => [
  `The brief the artist was given:\n${i.brief}`,
  `Images, in order: ${i.images.map((m, k) => `(${k + 1}) ${m.label}`).join('; ')}.`,
  `Checklist:\n${i.rubric.map((q) => `- ${q.id}: ${q.ask}`).join('\n')}`,
].join('\n\n')

/** The answers of a reply, one per question: a question the reply left out, or a reply that is not JSON, fails. */
export function parseVerdict(raw: string, rubric: JudgeQuestion[]): JudgeAnswer[] {
  let parsed: { answers?: { id?: unknown; pass?: unknown; why?: unknown }[] } | undefined
  const body = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)
  try { parsed = JSON.parse(body) } catch { parsed = undefined }
  const by = new Map((parsed?.answers ?? []).map((a) => [String(a.id), a]))
  return rubric.map((q) => {
    const a = by.get(q.id)
    return a && typeof a.pass === 'boolean' ? { id: q.id, pass: a.pass, why: String(a.why ?? '') } : { id: q.id, pass: false, why: 'the judge gave no answer' }
  })
}

export interface JudgeConfig { url: string; key: string; model: string; timeoutMs?: number; fetch?: typeof fetch }

export function openAIJudge(c: JudgeConfig): Judge {
  const call = c.fetch ?? fetch
  return {
    name: c.model,
    async judge(i) {
      const content = [
        { type: 'text', text: judgeUser(i) },
        ...i.images.flatMap((m, k) => [{ type: 'text', text: `Image ${k + 1}: ${m.label}` }, { type: 'image_url', image_url: { url: `data:image/png;base64,${m.png.toString('base64')}` } }]),
      ]
      const res = await call(`${c.url.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${c.key}` },
        body: JSON.stringify({ model: c.model, temperature: 0, messages: [{ role: 'system', content: JUDGE_SYSTEM }, { role: 'user', content }] }),
        signal: AbortSignal.timeout(c.timeoutMs ?? 120_000),
      })
      if (!res.ok) throw new Error(`judge ${c.model}: HTTP ${res.status}`)
      const raw = String(((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? '')
      return { model: c.model, answers: parseVerdict(raw, i.rubric), raw }
    },
  }
}

/** The judge the environment names, if it names one (a grade that needs a judge is pending without it). */
export function judgeFromEnv(env: NodeJS.ProcessEnv = process.env): Judge | undefined {
  const { BENCH_JUDGE_URL: url, BENCH_JUDGE_KEY: key, BENCH_JUDGE_MODEL: model } = env
  return url && key && model ? openAIJudge({ url, key, model }) : undefined
}

/** A judge that answers from a function: for tests, and for replaying recorded verdicts. */
export const scriptedJudge = (answer: (q: JudgeQuestion, i: JudgeInput) => boolean, name = 'scripted'): Judge => ({
  name,
  judge: async (i) => ({ model: name, answers: i.rubric.map((q) => ({ id: q.id, pass: answer(q, i), why: 'scripted' })) }),
})

/** A verdict as checks, and the share of the checklist that passed. */
export const judgeChecks = (v: JudgeVerdict): { checks: Check[]; score: number } => ({
  checks: v.answers.map((a) => ({ id: `judge:${a.id}`, ok: a.pass, basis: 'judge' as const, observed: a.why.slice(0, 160) })),
  score: v.answers.length ? v.answers.filter((a) => a.pass).length / v.answers.length : 0,
})
