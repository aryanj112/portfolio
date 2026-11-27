import { SiteShell } from "../components";

export default function MoreMePage() {
  return (
    <SiteShell title="More Me">
      <section className="storyIntro wishlist">
        <details>
          <summary>
            <h2>🎄 Christmas 2026 Wishlist</h2>
          </summary>
          <ul className="plainList">
            <li>💿 CD / vinyl player</li>
            <li>
              <span className="wishlistCategory">🎷 Blues and Jazz CDs / vinyls</span>
              <ul>
                <li>John Mayer</li>
                <li>Barney Kessel Plays Classics</li>
                <li>B.B. King</li>
                <li>Jimmy Reed</li>
                <li>AC/DC (not really jazz or blues, but cool)</li>
                <li>The Beatles</li>
                <li>Jimi Hendrix</li>
                <li>Stevie Ray Vaughan (SRV)</li>
              </ul>
            </li>
            <li>
              <span className="wishlistCategory">🏒 Hockey skates (size 9), either:</span>
              <ul>
                <li>Bauer Supreme M30 Ice Hockey Skates - Senior</li>
                <li>CCM Jetspeed FT860 Ice Hockey Skates - Senior</li>
              </ul>
            </li>
            <li>
              <span className="wishlistCategory">👕 Clothes</span>
              <ul>
                <li>Good rugby shirts</li>
                <li>Unique pants (not normal jeans, something cool and different)</li>
                <li>Belt</li>
                <li>Puffer</li>
              </ul>
            </li>
            <li>
              <span className="wishlistCategory">📚 Good books, hardcover only, beautiful cover, the little ribbon
              string bookmark thing</span>
              <ul>
                <li>Classics</li>
                <li>The Priya-recommended Toni Morrison ones</li>
                <li>The Picture of Dorian Gray</li>
              </ul>
            </li>
            <li>📷 Camera</li>
            <li>🧳 Suitcase (big or small, not sure yet)</li>
          </ul>
        </details>
      </section>
    </SiteShell>
  );
}
