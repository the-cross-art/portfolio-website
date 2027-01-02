const contributions = [
  {
    repo: 'vllm-project/vllm-metal',
    what: 'LFM2-VL image input on the paged path',
    pr: '#1182',
    url: 'https://github.com/vllm-project/vllm-metal/pull/1182',
    avatar: '/oss/vllm-project.png',
  },
  {
    repo: 'OpenNMT/CTranslate2',
    what: 'Model architecture support in the runtime',
    pr: '#2103',
    url: 'https://github.com/OpenNMT/CTranslate2/pull/2103',
    avatar: '/oss/OpenNMT.png',
  },
  {
    repo: 'huggingface/transformers',
    what: 'Decoder attention masking fix',
    pr: '#49135',
    url: 'https://github.com/huggingface/transformers/pull/49135',
    avatar: '/oss/huggingface.png',
  },
]

const llmdDetails = [
  'Prefill/decode disaggregation',
  'Approximate and exact prefix-cache-aware routing',
  'Observability and scaling',
]

export default function OpenSource() {
  return (
    <section id="open-source" className="py-24 px-6">
      <div className="max-w-5xl mx-auto">

        <div className="flex items-center gap-4 mb-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">featured work</h2>
          <div className="flex-1 h-px bg-black/[0.06] dark:bg-white/[0.05]" />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-10">
          llm-d in production, merged open-source contributions, and a local voice agent
        </p>

        <div className="border border-cyan-300/60 dark:border-cyan-400/30 rounded-2xl p-6 sm:p-8 bg-white dark:bg-white/[0.02]">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h3 className="text-slate-900 dark:text-slate-100 font-semibold text-lg">llm-d deployment at QuillBot</h3>
            <span className="px-2 py-0.5 bg-cyan-50 dark:bg-cyan-400/10 border border-cyan-200 dark:border-cyan-400/25 rounded text-cyan-700 dark:text-cyan-400 text-[10px] font-mono">
              production
            </span>
          </div>
          <p className="text-slate-700 dark:text-slate-400 text-sm leading-relaxed max-w-3xl">
            I deployed llm-d end to end at QuillBot, from the prefill/decode split through routing, observability and scaling.
          </p>
          <ul className="mt-5 grid gap-2 sm:grid-cols-3">
            {llmdDetails.map(d => (
              <li key={d} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300">
                <span className="text-cyan-700 dark:text-cyan-400 shrink-0">›</span>
                {d}
              </li>
            ))}
          </ul>
        </div>

        <h3 className="mt-10 mb-4 font-mono text-xs text-slate-600 dark:text-slate-400">merged open-source contributions</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributions.map((c, i) => (
            <a
              key={c.url}
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ['--tilt' as string]: i % 2 === 0 ? '0.5deg' : '-0.5deg' }}
              className="group card-tilt flex min-w-0 items-center gap-4 border border-black/[0.07] dark:border-white/[0.07] rounded-2xl p-5 bg-white dark:bg-white/[0.02] hover:border-black/[0.12] dark:hover:border-white/[0.14] hover:shadow-xl dark:hover:shadow-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.avatar}
                alt=""
                width={40}
                height={40}
                loading="lazy"
                className="w-10 h-10 rounded-xl shrink-0 border border-black/[0.06] dark:border-white/[0.08]"
              />

              <div className="min-w-0 flex-1">
                <div className="font-mono text-[13px] text-slate-800 dark:text-slate-200 truncate group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors">
                  {c.repo}
                </div>
                <div className="text-[13px] leading-snug text-slate-600 dark:text-slate-400 mt-0.5">
                  {c.what}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">{c.pr}</span>
                  <span className="px-1.5 py-px rounded border border-purple-300/60 dark:border-purple-400/30 bg-purple-50 dark:bg-purple-400/10 font-mono text-[10px] text-purple-700 dark:text-purple-300">
                    merged
                  </span>
                </div>
              </div>

              <span className="text-slate-600 dark:text-slate-400 group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors shrink-0">
                ↗
              </span>
            </a>
          ))}
        </div>

        <div className="mt-4 border border-black/[0.07] dark:border-white/[0.07] rounded-2xl p-6 bg-white/70 dark:bg-white/[0.02] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-slate-900 dark:text-slate-100 font-semibold text-[15px]">Local voice agent on Apple silicon</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-400 max-w-2xl">
              A speech-to-speech voice agent built on MLX, with Parakeet for speech recognition and Kokoro for speech synthesis, benchmarked for latency on my own machine.
            </p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="font-mono text-xl font-bold text-cyan-700 dark:text-cyan-400">1.58 s → 363 ms</p>
            <p className="font-mono text-xs text-slate-600 dark:text-slate-400 mt-1">latency</p>
          </div>
        </div>
      </div>
    </section>
  )
}
