/**
 * Writing section — Medium articles.
 *
 * Hand-maintained: Medium returns 403 to every direct fetch, so nothing here
 * can be pulled at build time. The one thing that does answer is the RSS feed
 * at medium.com/feed/@imrannaz326, which carries each post's title, date and
 * hero image — use it when adding a post, rather than guessing.
 *
 * Thumbnails are named after their article, not their position. They used to
 * be article-1..N, which meant inserting a post rewrote the contents of every
 * stable URL below it: caches kept serving the old bytes and every card showed
 * the previous article's banner. A slug never moves, and changing an image
 * changes its URL, so nothing can go stale.
 *
 * All of them are 1200x675 so the card's 16:9 box crops nothing. Pad a new one
 * to that ratio with its own edge colour rather than letting object-cover
 * slice the title off the top.
 * Keep them in step: a banner on the wrong card is worse than no banner,
 * because it quietly claims the piece is about something else.
 */

const articles = [
  {
    title: 'Inside DeepInfer: How DeepSeek Serves 155 Trillion Tokens a Day',
    date: 'Oct 22, 2026',
    url: 'https://medium.com/@imrannaz326/inside-deepinfer-how-deepseek-serves-155-trillion-tokens-a-day-a681b6591a41',
    tags: ['DeepSeek', 'Inference Engine', 'GPU Kernels'],
    readTime: '22 min',
    image: '/writing/deepinfer.jpg',
  },
  {
    title: 'Serving LLMs Through the GPU Drought: Capacity-Aware Inference with Automatic Instance-Type Fallback',
    date: 'Aug 23, 2026',
    url: 'https://medium.com/@imrannaz326/serving-llms-through-the-gpu-drought-capacity-aware-inference-with-automatic-instance-type-c376c104a4fb',
    tags: ['LLM Serving', 'GPU', 'Infrastructure'],
    readTime: '18 min',
    image: '/writing/gpu-drought.jpg',
  },
  {
    title: 'Serving Large Language Models on Kubernetes at Scale: Connection-Level Overload Protection for GPU Inference',
    date: 'Jul 27, 2026',
    url: 'https://medium.com/@imrannaz326/serving-large-language-models-on-kubernetes-at-scale-connection-level-overload-protection-for-gpu-787111226f98',
    tags: ['Kubernetes', 'LLM', 'GPU Inference'],
    readTime: '19 min',
    image: '/writing/overload-protection.jpg',
  },
  {
    title: 'The Hidden Cost of Process-Level GPU Concurrency: Why Your GPU Inference Server Wastes 75% of VRAM',
    date: 'May 10, 2026',
    url: 'https://medium.com/@imrannaz326/the-hidden-cost-of-process-level-gpu-concurrency-why-your-gpu-inference-server-wastes-75-of-vram-e5100db5d1e8',
    tags: ['GPU', 'VRAM', 'Concurrency'],
    readTime: '10 min',
    image: '/writing/process-concurrency.jpg',
  },
  {
    title: "I Opened the GPU Black Box For LLM Inference. Here's What I Found!",
    date: 'Apr 24, 2026',
    url: 'https://medium.com/@imrannaz326/i-opened-the-gpu-black-box-for-llm-inference-heres-what-i-found-0463f22e11aa',
    tags: ['GPU', 'LLM', 'Deep Dive'],
    readTime: '10 min',
    image: '/writing/gpu-black-box.jpg',
  },
  {
    title: 'How I Built a Smart Semantic Search for Quick Commerce Using LLMs',
    date: 'May 18, 2025',
    url: 'https://medium.com/@imrannaz326/how-i-built-a-smart-semantic-search-for-quick-commerce-using-llms-bca4777f2766',
    tags: ['LLM', 'Semantic Search', 'NLP'],
    readTime: '4 min',
    image: '/writing/semantic-search.jpg',
  },
  {
    title: 'Seamless Integration: Deploying FastAPI ML Inference Code with SageMaker BYOC + Nginx',
    date: 'Jun 26, 2023',
    url: 'https://medium.com/@imrannaz326/seamless-integration-deploying-fastapi-ml-inference-code-with-sagemaker-byoc-nginx-6802103f7a2c',
    tags: ['SageMaker', 'FastAPI', 'MLOps'],
    readTime: '5 min',
    image: '/writing/sagemaker-byoc.jpg',
  },
]

export default function Writing() {
  return (
    <section id="writing" className="py-24 px-6">
      <div className="max-w-5xl mx-auto">

        <div className="flex items-center gap-4 mb-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">writing</h2>
          <div className="flex-1 h-px bg-black/[0.06] dark:bg-white/[0.05]" />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-10">
          GPU inference internals · LLM serving at scale · Kubernetes · ML systems
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.map((a, i) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ["--tilt" as string]: i % 2 === 0 ? "0.5deg" : "-0.5deg" }}
              className="group border border-black/[0.07] dark:border-white/[0.07] rounded-2xl overflow-hidden bg-white dark:bg-white/[0.02] hover:border-black/[0.12] dark:hover:border-white/[0.12] card-tilt hover:shadow-xl dark:hover:shadow-none flex flex-col"
            >
              <div className="relative aspect-[16/9] overflow-hidden shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={a.image}
                  alt={a.title}
                  width={1200}
                  height={675}
                  loading="lazy"
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                />
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-slate-600 dark:text-slate-400 text-xs">{a.date}</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 text-[10px]">{a.readTime}</span>
                </div>

                <h3 className="text-slate-800 dark:text-slate-300 group-hover:text-black dark:group-hover:text-slate-100 text-sm font-medium leading-snug mb-3 transition-colors flex-1">
                  {a.title}
                </h3>

                <div className="flex flex-wrap gap-1.5">
                  {a.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 bg-black/[0.04] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.06] rounded text-slate-600 dark:text-slate-400 text-[10px] font-mono"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.05] flex items-center justify-between">
                  <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">Read on Medium</span>
                  <span className="text-slate-600 dark:text-slate-400 group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors text-sm">↗</span>
                </div>
              </div>
            </a>
          ))}
        </div>

        <p className="mt-8 text-center">
          <a
            href="https://medium.com/@imrannaz326"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-sm text-slate-600 dark:text-slate-400 hover:text-cyan-700 dark:hover:text-cyan-400 transition-colors"
          >
            all articles on Medium ↗
          </a>
        </p>
      </div>
    </section>
  )
}
