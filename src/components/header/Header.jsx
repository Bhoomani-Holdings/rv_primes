import React from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../routes/routesPath";
import bhoomaniLogo from "../../assets/bhoomani-logo.png";
import "./Header.css";
import Navigation from "../navigation/Navigation.jsx";

function Header() {
    const navigate = useNavigate();
    return (
        <header className="site-header">
            <div className="header-container">
                <div className="logo-wrapper">
                    <img className="logo-icon" src={bhoomaniLogo} alt="Bhoomani Holdings logo" />
                    <div className="logo-text">
                        <h2 className="logo-title">BHOOMANI HOLDINGS PRIVATE LIMITED</h2>
                        <p className="logo-subtitle">COLLECTIVE GROWTH. SECURE FUTURE.</p>
                    </div>
                </div>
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
