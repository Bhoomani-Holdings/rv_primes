import React,{useState} from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../routes/routesPath";
import "./Footer.css";

function Footer() {

        return (
            <footer className="footer">
                <div className="footer-container">
                    {/* Left Section */}
                    <div className="footer-brand">
                        <Link to={ROUTES.HOME} className="footer-logo" aria-label="Go to home page" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                            <img className="footer-icon" src="/Bhoomani%20Holdings%20LOGO.png" alt="Bhoomani Holdings logo" />
                            <h2>Bhoomani Holdings</h2>
                        </Link>

                        <p className="footer-desc">
                            Building sustainable assets and creating
                            lasting value through smart investments and 
                            ethical business practices.
                        </p>

                        <div className="social-icons">
                            <a href="https://www.facebook.com/share/1HDgrKzjf1/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z"/></svg></a>
                            <a href="https://www.instagram.com/bhoomaniholdings/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M7.8 2h8.4A5.8 5.8 0 0122 7.8v8.4a5.8 5.8 0 01-5.8 5.8H7.8A5.8 5.8 0 012 16.2V7.8A5.8 5.8 0 017.8 2zm-.2 2A3.6 3.6 0 004 7.6v8.8A3.6 3.6 0 007.6 20h8.8a3.6 3.6 0 003.6-3.6V7.6A3.6 3.6 0 0016.4 4H7.6zM12 7a5 5 0 110 10 5 5 0 010-10zm0 2a3 3 0 100 6 3 3 0 000-6zm5.2-3.1a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z"/></svg></a>
                            <a href="https://www.linkedin.com/company/bhoomaniholdings/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.4 9h2.9v9.6H5.4V9zm1.4-4.6a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM10 9h2.8v1.3c.4-.8 1.4-1.5 2.8-1.5 3 0 3.5 2 3.5 4.5v5.3h-2.9v-4.7c0-1.1 0-2.6-1.6-2.6s-1.8 1.2-1.8 2.5v4.8H10V9z"/></svg></a>
                            <a href="https://www.youtube.com/channel/UCJlnk_iG1qIyiUy9RPR3VCg" target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 00.5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg></a>
                        </div>
                    </div>
                    
                    {/* Company Info */}

                    <div className="footer-column">
                        <h3>COMPANY</h3>
                        
                        <Link to={ROUTES.ABOUT_US}>About Us</Link>
                        <Link to={ROUTES.OUR_BUSINESS}>Our Business</Link>
                        <Link to={ROUTES.OUR_TEAM}>Our Team</Link>
                        <Link to={ROUTES.NEWS_AND_UPDATES}>News &amp; Updates</Link>
                        <Link to={ROUTES.CAREERS}>Careers</Link>
                        <Link to={ROUTES.CONTACT}>Contact</Link>
                    </div>

                    {/* Investors */}
                    <div className="footer-column">
                        <h3>INVESTORS</h3>
                        <Link to={ROUTES.INVESTOR_OPPORTUNITIES}>Investor Opportunities</Link>
                        <Link to={ROUTES.HOW_IT_WORKS}>How It Works</Link>
                        <Link to={ROUTES.LOGIN}>Investor Login</Link>
                        <Link to={ROUTES.REFUND_POLICY}>Refund Policy</Link>
                        <Link to={ROUTES.FAQS}>FAQs</Link>
                        <Link to={ROUTES.DOCUMENTS}>Documents</Link>
                    </div>

                    {/* Legal */}
                    <div className="footer-column">
                        <h3>LEGAL</h3>
                        <Link to={ROUTES.PRIVACY_POLICY}>Privacy Policy</Link>
                        <Link to={ROUTES.KYC_POLICY}>KYC Policy</Link>
                        <Link to={ROUTES.DISCLAIMER}>Disclaimer</Link>
                        <Link to={ROUTES.TERMS_AND_CONDITIONS}>Terms and Conditions</Link>
                        <Link to={ROUTES.SITEMAP}>Sitemap</Link>
                    </div>

                    {/* Contact Info */}
                    <div className="footer-column">
                        <h3>CONTACT US</h3>
                        <a className="contact-item" href="tel:+917036280364">
                            <span aria-hidden="true">📞</span>
                            <span>+91 70362 80364</span>
                        </a>
                        <a className="contact-item" href="mailto:Raghuvind@Bhoomaniholdings.com">
                            <span aria-hidden="true">✉️</span>
                            <span>Raghuvind@Bhoomaniholdings.com</span>
                        </a>
                        <a
                            className="contact-item"
                            href="https://www.google.com/maps/place/Bhoomani+Holdings+Private+Limited/@17.8547694,79.7801886,17z/data=!3m1!4b1!4m6!3m5!1s0xa3ba6ec9dc778be3:0xc5b55f49a350ffb0!8m2!3d17.8547694!4d79.7827635!16s%2Fg%2F11zx2_wlv7?entry=ttu&g_ep=EgoyMDI2MTIwMi4wIKXMDSoASAFQAw%3D%3D"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <span aria-hidden="true">📍</span>
                            <span>1-21, Mudhigonda, Nekkonda, Warangal, Telangana, India</span>
                        </a>
                    </div>

                </div>

                {/* Footer Bottom */}
                <div className="footer-bottom">
                    <p>&copy; {new Date().getFullYear()} Bhoomani Holdings Private Limited.
                         All rights reserved.</p>

                    <div className="footer-links">
                        <Link to={ROUTES.PRIVACY_POLICY}>Privacy Policy</Link>
                        <Link to={ROUTES.TERMS_OF_USE}>Terms of Use</Link>
                        <Link to={ROUTES.DISCLAIMER}>Disclaimer</Link>
                    </div>
                </div>

            </footer>
        );
}

export default Footer;
