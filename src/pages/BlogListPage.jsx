import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/client';
import MediaImage from '@/components/ui/MediaImage';
import { blogDate } from '@/utils/blog';

const PAGE_SIZE = 12;

export default function BlogListPage() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    document.title = 'Blog | Blumaq Diamonds';
    const controller = new AbortController();
    api.get('/blogs', { params: { page, limit: PAGE_SIZE }, signal: controller.signal })
      .then(({ data }) => {
        setPosts((current) => (page === 1 ? data.data : [...current, ...data.data]));
        setPages(data.pagination?.pages || 1);
        setStatus('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [page]);

  return (
    <main className="blog">
      <div className="wrap">
        <header className="sh blog-hero">
          <span className="k">Journal</span>
          <h1>The Blumaq <em>blog</em></h1>
          <p>Diamond guides, styling ideas and the stories behind our jewellery.</p>
        </header>
        {status === 'error' && !posts.length && <p className="blog-note" role="alert">The blog could not be loaded. Please try again shortly.</p>}
        {status === 'ready' && !posts.length && <p className="blog-note">New articles are on their way.</p>}
        <div className="blog-grid">
          {posts.map((post) => (
            <article key={post.slug} className="blog-card">
              <Link to={`/blogs/${post.slug}`} className="blog-card-img" aria-hidden="true" tabIndex={-1}>
                <MediaImage asset={post.image} variant="m" alt="" loading="lazy" />
              </Link>
              <div className="blog-card-body">
                <time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time>
                <h2><Link to={`/blogs/${post.slug}`}>{post.title}</Link></h2>
                {post.briefDescription && <p>{post.briefDescription}</p>}
                <Link to={`/blogs/${post.slug}`} className="blog-more">Read article</Link>
              </div>
            </article>
          ))}
          {status === 'loading' && Array.from({ length: posts.length ? 3 : 6 }, (_, index) => <div key={`s${index}`} className="blog-card blog-skel" aria-hidden="true" />)}
        </div>
        {status === 'ready' && page < pages && (
          <div className="blog-load"><button type="button" className="btn line" onClick={() => { setStatus('loading'); setPage(page + 1); }}>Load more articles</button></div>
        )}
      </div>
    </main>
  );
}
