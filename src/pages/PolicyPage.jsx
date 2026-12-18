import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/client';
import { POLICY_PAGES, policyBlocks } from '@/utils/policyPages';

export default function PolicyPage({ path }) {
  const page = POLICY_PAGES[path];
  const [state, setState] = useState({ status: 'loading', content: '', updatedAt: null });

  useEffect(() => {
    document.title = `${page.title} | Blumaq Diamonds`;
    const controller = new AbortController();
    api.get(`/pages/${page.type}`, { signal: controller.signal })
      .then(({ data }) => setState({ status: 'ready', content: data.data.content, updatedAt: data.data.updatedAt }))
      .catch((error) => { if (!controller.signal.aborted) setState({ status: error.response?.status === 404 ? 'missing' : 'error', content: '', updatedAt: null }); });
    return () => controller.abort();
  }, [page]);

  const updated = state.updatedAt ? new Date(state.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (
    <main className="policy">
      <div className="wrap policy-wrap">
        <header className="sh policy-hero">
          <span className="k">Blumaq Diamonds</span>
          <h1>{page.title}</h1>
          {updated && <p>Last updated {updated}</p>}
        </header>
        {state.status === 'loading' && <p className="policy-note" role="status">Loading…</p>}
        {state.status === 'missing' && <p className="policy-note">This page is being prepared. For any questions, please <Link to="/contact">contact us</Link>.</p>}
        {state.status === 'error' && <p className="policy-note" role="alert">This page could not be loaded. Please try again shortly.</p>}
        {state.status === 'ready' && <article className="policy-body">
          {policyBlocks(state.content).map(({ heading, body }, index) => (
            <section key={index}>
              {heading && <h2>{heading}</h2>}
              {body && <p>{body}</p>}
            </section>
          ))}
        </article>}
      </div>
    </main>
  );
}
