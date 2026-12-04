import { COUNTRIES, useCurrency } from "../currency";

// Country picker in the navbar. The country decides the currency prices are shown in.
const DropDownCountry = () => {
    const { country, setCountry, wanted, code } = useCurrency();
    return (
        <>
        {/* the server has no exchange rates for the chosen currency: say that prices stay in USD */}
        {wanted !== code && <span className="nav-hint">no rates, prices in {code}</span>}
        <select className="nav-select" aria-label="Country and currency" value={country}
            onChange={(e) => setCountry(e.target.value)}>
            {COUNTRIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.code})</option>
            ))}
        </select>
        </>
    );
};
export default DropDownCountry;
