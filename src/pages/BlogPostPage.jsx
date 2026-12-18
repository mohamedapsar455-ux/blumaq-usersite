import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '@/api/client';
import MediaImage from '@/components/ui/MediaImage';
import SafeHtml from '@/utils/safeHtml';
import { blogDate, setMetaDescription } from '@/utils/blog';

export default function BlogPostPage() {
  const { slug } = useParams();
  const [loaded, setLoaded] = useState({ slug: null, status: 'loading', post: null });

  useEffect(() => {
    const controller = new AbortController();
    window.scrollTo(0, 0);
    api.get(`/blogs/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(({ data }) => setLoaded({ slug, status: 'ready', post: data.data }))
      .catch((error) => { if (!controller.signal.aborted) setLoaded({ slug, status: error.response?.status === 404 ? 'missing' : 'error', post: null }); });
    return () => controller.abort();
  }, [slug]);

  // Until the article for this address arrives, show the loading state (also when moving to another article).
  const state = loaded.slug === slug ? loaded : { status: 'loading', post: null };
  const post = state.post;
  useEffect(() => {
    if (!post) return undefined;
    document.title = post.seo?.title || `${post.title} | Blumaq Diamonds`;
    return setMetaDescription(post.seo?.description || post.briefDescription);
  }, [post]);

  if (state.status !== 'ready') {
    return (
      <main className="blog">
        <div className="wrap blog-post">
          {state.status === 'loading' && <p className="blog-note" role="status">Loading article…</p>}
          {state.status === 'missing' && <p className="blog-note">This article could not be found. <Link to="/blogs">See all articles</Link>.</p>}
          {state.status === 'error' && <p className="blog-note" role="alert">This article could not be loaded. Please try again shortly.</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="blog">
      <article className="wrap blog-post">
        <nav className="blog-crumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/blogs">Blog</Link></nav>
        <header className="blog-post-head">
          <time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time>
          <h1>{post.title}</h1>
        </header>
        {post.image && <figure className="blog-post-img"><MediaImage asset={post.image} variant="l" alt={post.title} /></figure>}
        <SafeHtml className="blog-body" html={post.html} />
        <aside className="blog-cta">
          <h2>Find your piece at Blumaq Diamonds</h2>
          <p>Certified natural diamonds in 18K and 22K gold, crafted in Madurai.</p>
          <div><Link to="/shop" className="btn">Shop jewellery</Link><Link to="/contact" className="btn line">Contact us</Link></div>
        </aside>
        {(post.newer || post.older) && (
          <nav className="blog-pager" aria-label="More articles">
            {post.older ? <Link to={`/blogs/${post.older.slug}`}><small>Previous article</small>{post.older.title}</Link> : <span />}
            {post.newer ? <Link to={`/blogs/${post.newer.slug}`} className="next"><small>Next article</small>{post.newer.title}</Link> : <span />}
          </nav>
        )}
      </article>
    </main>
  );
}
