import defaults from '@/utils/customerContentDefaults';

export default function CustomerReviews({ links }) {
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
            <p>Read what Madurai says about Blumaq</p>
          </div>
          <div className="customer-review-actions">
            <a className="btn line sm" href={links?.reviewsUrl || defaults.reviewsUrl} target="_blank" rel="noreferrer">Read reviews</a>
            <a className="btn navy sm" href={links?.writeReviewUrl || defaults.writeReviewUrl} target="_blank" rel="noreferrer">Write a review</a>
          </div>
        </div>
      </div>
    </section>
  );
}
