import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiMinus, FiPlus, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { useInvestmentBasket } from "../../../hooks/useInvestmentBasket";
import { getInvestorAccessStatus } from "../../../services/investorService";
import { ROUTES } from "../../../routes/routesPath";
import "./InvestorCart.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});
const formatCurrency = (value) => currency.format(Number(value) || 0);

const quantityLabel = (item) => {
  if (item.source === "dashboard") return `${item.quantity} ${Number(item.quantity) === 1 ? "unit" : "units"}`;
  return item.sqYards ? `${item.sqYards} sq yd` : `${item.quantity} ${item.unitKey || "unit"}`;
};

export default function InvestorCart() {
  const navigate = useNavigate();
  const { items, addItem, removeItem, clearBasket } = useInvestmentBasket();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const hasUnpriced = items.some((item) => !(Number(item.amount) > 0));

  const changeQuantity = (item, delta) => {
    const quantity = Math.max(1, (Number(item.quantity) || 1) + delta);
    addItem({ ...item, quantity, amount: item.unitPrice ? item.unitPrice * quantity : item.amount });
  };

  const changeAmount = (item, value) => {
    addItem({ ...item, amount: Math.max(0, Number(value) || 0) });
  };

  // Buy Now: KYC must be approved first, then the payment gateway opens for everything in the cart.
  const handleBuyNow = async () => {
    setError("");
    if (!items.length) return;
    if (hasUnpriced) {
      setError("Enter an amount for every property in your cart before buying.");
      return;
    }
    setBusy(true);
    try {
      const access = await getInvestorAccessStatus();
      if (access && access.kycApproved === false) {
        navigate(ROUTES.INVESTOR_KYC_APPROVALS);
        return;
      }
      navigate(`${ROUTES.INVESTOR_PAYMENT}?source=cart`);
    } catch {
      // Layout guards still enforce KYC, so it is safe to continue to the gateway.
      navigate(`${ROUTES.INVESTOR_PAYMENT}?source=cart`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="inv-cart">
      <div className="inv-cart__head">
        <div>
          <p className="inv-cart__eyebrow">Investor portal</p>
          <h1>My cart</h1>
          <p className="inv-cart__sub">Properties you are interested in. Review them and buy when you are ready.</p>
        </div>
        {items.length > 0 && (
          <button type="button" className="inv-cart__clear" onClick={clearBasket}>
            <FiTrash2 aria-hidden="true" /> Clear cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <section className="inv-cart__empty">
          <FiShoppingCart aria-hidden="true" />
          <h2>Your cart is empty</h2>
          <p>Add properties you like from the projects list and they will show up here.</p>
          <Link to={ROUTES.INVESTOR_PROJECTS} className="inv-cart__primary">Browse projects</Link>
        </section>
      ) : (
        <div className="inv-cart__layout">
          <ul className="inv-cart__list">
            {items.map((item) => (
              <li key={item.projectId} className="inv-cart__item">
                <div className="inv-cart__info">
                  {item.category && <span className="inv-cart__tag">{item.category}</span>}
                  <h3>{item.name}</h3>
                  {item.location && <p className="inv-cart__muted">{item.location}</p>}
                  <p className="inv-cart__muted">{quantityLabel(item)}</p>
                </div>

                <div className="inv-cart__controls">
                  {item.unitPrice > 0 && (
                    <div className="inv-cart__stepper" role="group" aria-label={`Quantity for ${item.name}`}>
                      <button type="button" onClick={() => changeQuantity(item, -1)} disabled={Number(item.quantity) <= 1} aria-label="Decrease quantity"><FiMinus aria-hidden="true" /></button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => changeQuantity(item, 1)} aria-label="Increase quantity"><FiPlus aria-hidden="true" /></button>
                    </div>
                  )}
                  {Number(item.amount) > 0 ? (
                    <strong className="inv-cart__amount">{formatCurrency(item.amount)}</strong>
                  ) : (
                    <label className="inv-cart__amount-input">
                      Amount (₹)
                      <input type="number" min="1" inputMode="numeric" onChange={(event) => changeAmount(item, event.target.value)} />
                    </label>
                  )}
                  <button type="button" className="inv-cart__remove" onClick={() => removeItem(item.projectId)} aria-label={`Remove ${item.name}`}>
                    <FiTrash2 aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="inv-cart__summary" aria-label="Order summary">
            <h2>Summary</h2>
            <dl>
              <div><dt>Properties</dt><dd>{items.length}</dd></div>
              <div className="inv-cart__total"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
            </dl>
            {error && <p className="inv-cart__error" role="alert">{error}</p>}
            <button type="button" className="inv-cart__primary" onClick={handleBuyNow} disabled={busy}>
              {busy ? "Please wait…" : "Buy Now"} <FiArrowRight aria-hidden="true" />
            </button>
            <small>KYC is verified first, then you continue to the payment gateway.</small>
          </aside>
        </div>
      )}
    </main>
  );
}
