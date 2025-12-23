import './Home.css';
import { Link } from 'react-router-dom';
import { Trophy, Users, Target, Zap } from '../../components/Icons';

const Home = () => {
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-bg"></div>
        <div className="container hero-content">
          <h1 className="hero-title fade-in">
            Bienvenue à <span className="gradient-text">THE BUNKER</span>
          </h1>
          <p className="hero-subtitle slide-up">
            La plateforme ultime pour organiser et participer aux tournois de jeux
          </p>
          <div className="hero-actions slide-up">
            <Link to="/tournaments" className="btn btn-primary btn-glow btn-large">
              <Trophy size={20} />
              Voir les tournois
            </Link>
            <Link to="/register" className="btn btn-secondary btn-large">
              Rejoindre maintenant
            </Link>
          </div>
        </div>
        <div className="hero-particles">
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2 className="section-title gradient-text">Pourquoi The Bunker ?</h2>
          <div className="features-grid">
            <div className="feature-card card-hover">
              <div className="feature-icon">
                <Trophy />
              </div>
              <h3>Tournois Organisés</h3>
              <p>Système automatique de groupes et brackets pour une compétition équitable</p>
            </div>

            <div className="feature-card card-hover">
              <div className="feature-icon">
                <Users />
              </div>
              <h3>Communauté Active</h3>
              <p>Rejoignez des milliers de joueurs passionnés et compétitifs</p>
            </div>

            <div className="feature-card card-hover">
              <div className="feature-icon">
                <Target />
              </div>
              <h3>Classement Global</h3>
              <p>Suivez vos performances et grimpez dans le classement</p>
            </div>

            <div className="feature-card card-hover">
              <div className="feature-icon">
                <Zap />
              </div>
              <h3>Résultats en Direct</h3>
              <p>Notifications instantanées pour vos matchs et résultats</p>
            </div>
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="container cta-content">
          <h2 className="cta-title">Prêt à dominer la compétition ?</h2>
          <p className="cta-text">Inscrivez-vous maintenant et participez à votre premier tournoi</p>
          <Link to="/register" className="btn btn-primary btn-glow btn-large">
            Créer un compte
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
