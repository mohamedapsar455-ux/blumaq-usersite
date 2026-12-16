import { Link } from 'react-router-dom';

export default function SeoSection() {
  return (
    <section className="seo">
      <div className="wrap">
        <h6>Diamond jewellery in Madurai</h6>
        <p>
          <Link to="/shop?cat=rings">Diamond Rings in Madurai</Link> |{' '}
          <Link to="/shop?cat=earrings">Diamond Earrings in Madurai</Link> |{' '}
          <Link to="/shop?cat=jhumkas">Diamond Jhumkas in Madurai</Link> |{' '}
          <Link to="/shop?cat=necklaces">Diamond Necklaces in Madurai</Link> |{' '}
          <Link to="/shop?cat=pendants">Diamond Pendants in Madurai</Link> |{' '}
          <Link to="/shop?cat=bangles">Diamond Bangles in Madurai</Link> |{' '}
          <Link to="/shop?cat=bracelets">Diamond Bracelets in Madurai</Link> |{' '}
          <Link to="/shop?cat=nosepins">Diamond Nose Pins in Madurai</Link>
        </p>
        <h6>About Blumaq Diamonds</h6>
        <p style={{ margin: 0 }}>
          Blumaq Diamonds at AK Towers, Vaigai Colony, Madurai, crafts certified natural diamond jewellery — solitaire rings,
          diamond jhumkas, bridal necklaces, bangles, pendants and nose pins — in 18K gold, with IGI
          certification, dosham-free diamonds, lifetime exchange and free try-at-home in Madurai.
        </p>
      </div>
    </section>
  );
}
