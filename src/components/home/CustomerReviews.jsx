import { useEffect, useState } from 'react';
import api from '@/api/client';
import defaults from '@/utils/customerContentDefaults';

export default function CustomerReviews({ links, summary }) {
  // Reviews are shown by default; the button lets visitors collapse them.
  const [open, setOpen] = useState(true);
  const [reviews, setReviews] = useState(null);
  const [loading, setLoading] = useState(true);
  const url = links?.reviewsUrl || defaults.reviewsUrl;

  useEffect(() => {
    let active = true;
    api.get('/homepage/reviews')
      .then((response) => {
        const items = response.data?.data;
        if (active) setReviews(Array.isArray(items) ? items : []);
      })
      .catch(() => { if (active) setReviews([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const toggleReviews = () => setOpen((current) => !current);

  return (
    <section className="sec" aria-labelledby="customer-reviews-heading">
      <div className="wrap">
        <div className="shr">
          <div>
            <span className="k">Customer love</span>
            <h2 id="customer-reviews-heading">What Madurai <em>says</em></h2>
          </div>
        </div>
        <div className="customer-review-card">
          <span className="customer-review-mark" aria-hidden="true">G</span>
          <div>
            <strong>Rated by our customers on Google</strong>
            {summary?.rating > 0 && summary.rating <= 5 ? (
              <div className="review-score">
                <b>{summary.rating.toFixed(1)} / 5</b>
                <span className="review-stars" aria-hidden="true" style={{ '--score': summary.rating * 20 + '%' }}>★★★★★</span>
                <small>Overall Google rating · {new Date(summary.checkedOn).toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
                })}</small>
              </div>
            ) : <p>Read what Madurai says about Blumaq</p>}
          </div>
          <div className="customer-review-actions">
            <button type="button" className="btn line sm" aria-expanded={open}
              aria-controls="google-feedback" onClick={toggleReviews}>{open ? 'Hide reviews' : 'Read reviews'}</button>
            <a className="btn navy sm" href={links?.writeReviewUrl || defaults.writeReviewUrl} target="_blank" rel="noreferrer">Write a review</a>
          </div>
        </div>
        <div id="google-feedback" hidden={!open} aria-live="polite">
          {loading ? <p role="status">Loading reviews…</p> : reviews?.length ? (
            <div className="feedback-grid">
              {reviews.map(({ author, profile, rating, feedback }, i) => (
                <article key={author + i}>
                  <strong>{profile ? <a href={profile} target="_blank" rel="noreferrer">{author}</a> : author}</strong>
                  <span role="img" aria-label={rating + ' out of 5 stars'}>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
                  <p>{feedback}</p>
                </article>
              ))}
            </div>
          ) : <p>Individual reviews are available on Google Maps.</p>}
          <a className="lk" href={url} target="_blank" rel="noreferrer">View all reviews on Google Maps ↗</a>
        </div>
      </div>
    </section>
  );
}
