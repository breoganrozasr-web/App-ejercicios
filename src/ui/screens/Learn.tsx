import { ArrowLeft, ChevronRight, ExternalLink, Library } from 'lucide-react'
import { useEffect } from 'react'
import { useApp } from '../../App'
import { ARTICLES, ARTICLE_ALIAS, ARTICLE_GROUPS, SCOPE_NOTE, SOURCES, SOURCE_BY_CODE, type Article, type SourceEntry } from '../../domain/content/learn'
import { back, href } from '../router'

const BY_ID: Record<string, Article> = Object.fromEntries(ARTICLES.map((a) => [a.id, a]))

/** «Aprender»: textos cortos y biblioteca de fuentes. Se lee sin conexión; los enlaces necesitan internet. */
export function LearnScreen({ section, focus }: { section?: string; focus?: string | null }) {
  const { profile } = useApp()
  if (section === 'fuentes') return <SourcesScreen focus={focus ?? null} />
  const article = section ? BY_ID[ARTICLE_ALIAS[section] ?? section] : undefined
  const minor = profile?.ageBand === '14to17' || profile?.ageBand === 'under14'
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back(article ? 'aprender' : 'ajustes')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Aprender</span>
      </header>
      <main className="page">
        {article ? (
          <>
            <section className="card stack">
              <h1 style={{ fontSize: '1.5rem' }}>{article.title}</h1>
              <p>{minor && article.youth ? article.youth : article.body}</p>
              <details className="more">
                <summary>De dónde sale</summary>
                <div className="stack-sm" style={{ paddingTop: 8 }}>
                  {article.certainty && <p className="small">Seguridad: {article.certainty.charAt(0).toLowerCase() + article.certainty.slice(1)}</p>}
                  <SourceLinks codes={article.sources} />
                </div>
              </details>
            </section>
            <a className="btn ghost small" style={{ alignSelf: 'flex-start' }} href={href('aprender')}>Todos los textos</a>
          </>
        ) : (
          <>
            {ARTICLE_GROUPS.map((g) => (
              <section key={g.title} className="stack-sm">
                <h2 className="section-title">{g.title}</h2>
                <div className="card flat list" style={{ padding: '0 12px' }}>
                  {g.ids.map((id) => BY_ID[id]).map((a) => (
                    <a key={a.id} className="list-item" href={href(`aprender/${a.id}`)}>
                      <span className="grow" style={{ fontWeight: 650 }}>{a.title}</span>
                      <ChevronRight size={18} className="faint" aria-hidden />
                    </a>
                  ))}
                </div>
              </section>
            ))}
            <a className="btn soft" href={href('aprender/fuentes')}><Library size={18} aria-hidden /> Biblioteca de fuentes</a>
          </>
        )}
      </main>
    </>
  )
}

function SourceLinks({ codes }: { codes: string[] }) {
  return (
    <ul className="small stack-sm" style={{ margin: 0, paddingLeft: 18 }}>
      {codes.map((c) => <li key={c}>{c === 'FORJA' ? 'Es una regla práctica de la app, no sale de un estudio.' : <a href={href(`aprender/fuentes?f=${c}`)}>{SOURCE_BY_CODE[c]?.title ?? c}</a>}</li>)}
    </ul>
  )
}

const KINDS: { title: string; kinds: SourceEntry['kind'][] }[] = [
  { title: 'Estudios y guías', kinds: ['cientifica', 'f2026'] },
  { title: 'Superseries, descendentes y rest-pause', kinds: ['avanzada'] },
  { title: 'Vuelta tras una pausa, cardio, anatomía y técnica', kinds: ['s2026', 'tecnica'] },
]

function SourcesScreen({ focus }: { focus: string | null }) {
  // Varias fichas antiguas son la misma publicación: se enseña una vez y los enlaces llevan a ella.
  const root = (c: string | null): string | null => (c && SOURCE_BY_CODE[c]?.sameAs ? root(SOURCE_BY_CODE[c].sameAs) : c)
  const target = root(focus)
  useEffect(() => {
    if (!target) return
    const t = window.setTimeout(() => document.getElementById(`src-${target}`)?.scrollIntoView({ block: 'start' }), 120)
    return () => window.clearTimeout(t)
  }, [target])
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('aprender')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Biblioteca de fuentes</span>
      </header>
      <main className="page">
        <p className="small muted">{SCOPE_NOTE}</p>
        {KINDS.map((g) => (
          <section key={g.title} className="stack-sm">
            <h2 className="section-title">{g.title}</h2>
            <div className="card flat list" style={{ padding: '0 12px' }}>
              {SOURCES.filter((s) => g.kinds.includes(s.kind) && !s.sameAs).map((s) => (
                <details key={s.code} id={`src-${s.code}`} className="more" open={target === s.code} style={{ scrollMarginTop: 70 }}>
                  <summary>{s.title}</summary>
                  <div className="stack-sm small" style={{ padding: '4px 0 12px' }}>
                    {s.synthesis && <p>{s.synthesis}</p>}
                    {s.decision && <p><strong>En la app:</strong> {s.decision}</p>}
                    <p className="tiny muted">{s.scope}</p>
                    <div className="row wrap" style={{ gap: 6 }}>
                      {s.urls.filter((u) => !u.includes('youtube')).map((u) => <a key={u} className="btn small ghost" href={u} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden /> {u.includes('doi.org') ? 'DOI' : 'Abrir'}</a>)}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  )
}
