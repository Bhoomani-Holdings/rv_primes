import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "../../routes/routesPath";
import "./Header.css";
import Navigation from "../navigation/Navigation.jsx";

function Header() {
    const navigate = useNavigate();
    return (
        <header className="site-header">
            <div className="header-container">
                <Link className="logo-wrapper" to={ROUTES.HOME} aria-label="Bhoomani Holdings home">
                    <img className="logo-icon" src="/Bhoomani%20Holdings%20LOGO.png" alt="Bhoomani Holdings logo" />
                    <div className="logo-text">
                        <h2 className="logo-title">BHOOMANI HOLDINGS PRIVATE LIMITED</h2>
                        <p className="logo-subtitle">COLLECTIVE GROWTH. SECURE FUTURE.</p>
                    </div>
                </Link>
                <Navigation />
                <button
                    className="login-btn desktop-btn"
                    type="button"
                    onClick={() => navigate(ROUTES.LOGIN)}
                >
                    Investor Login
                </button>
            </div>
        </header>
    )
}

export default Header;
