import { Link } from 'react-router-dom';

export default function SeoSection() {
  return (
    <section className="seo">
      <div className="wrap">
        <h6>Diamond jewellery in Madurai</h6>
        <p>
          <Link to="/category/rings">Diamond Rings in Madurai</Link> |{' '}
          <Link to="/category/earrings">Diamond Earrings in Madurai</Link> |{' '}
          <Link to="/category/jhumkas">Diamond Jhumkas in Madurai</Link> |{' '}
          <Link to="/category/necklaces">Diamond Necklaces in Madurai</Link> |{' '}
          <Link to="/category/pendants">Diamond Pendants in Madurai</Link> |{' '}
          <Link to="/category/bangles">Diamond Bangles in Madurai</Link> |{' '}
          <Link to="/category/bracelets">Diamond Bracelets in Madurai</Link> |{' '}
          <Link to="/category/nosepins">Diamond Nose Pins in Madurai</Link>
        </p>
        <h6>About Blumaq Diamonds</h6>
        <p style={{ margin: 0 }}>
          Blumaq Diamonds, Madurai, crafts certified natural diamond jewellery — solitaire rings,
          diamond jhumkas, bridal necklaces, bangles, pendants and nose pins — in 18K gold, with IGI
          certification, dosham-free diamonds, lifetime exchange and free try-at-home in Madurai.
        </p>
      </div>
    </section>
  );
}
