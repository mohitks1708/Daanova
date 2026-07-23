import { Link } from 'react-router'
import './PublicFooter.css'

function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="public-footer__brand">
        <Link to="/" aria-label="Daanova home">Daanova</Link>
        <p>Giving with trust. Creating visible impact.</p>
      </div>
      <div className="public-footer__links">
        <div><h2>Discover</h2><Link to="/requirements">Explore needs</Link><Link to="/ngos">Verified NGOs</Link><Link to="/ngos#verification">How verification works</Link></div>
        <div><h2>Participate</h2><Link to="/register/donor">Register as a donor</Link><Link to="/register/ngo">Register your NGO</Link><Link to="/login">Login</Link></div>
        <div><h2>Safety</h2><p>Never share passwords or arrange unrecorded donations.</p><a href="mailto:support@daanova.local">Report a concern</a></div>
      </div>
      <div className="public-footer__bottom"><span>© {new Date().getFullYear()} Daanova</span><span>Built for accountable item donations</span></div>
    </footer>
  )
}

export default PublicFooter
