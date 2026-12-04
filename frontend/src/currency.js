import { createContext, useContext, useEffect, useState } from "react";
import api from "./api";

// Prices are stored in USD. The visitor picks a country in the navbar; the rate for its
// currency is fetched once (GET /currencyRate) and all prices are converted in the browser.
// Without an exchange-rate key on the server the rate is 1 and prices stay in USD.
export const COUNTRIES = [
    { name: 'USA', code: 'USD' },
    { name: 'Egypt', code: 'EGP' },
    { name: 'Germany', code: 'EUR' },
    { name: 'Belgium', code: 'EUR' },
    { name: 'Afghanistan', code: 'AFN' },
    { name: 'Chile', code: 'CLP' },
    { name: 'Croatia', code: 'HRK' },
];

const CurrencyContext = createContext({ country: 'USA', code: 'USD', rate: 1, setCountry: () => {} });

export const CurrencyProvider = ({ children }) => {
    const [country, setCountryState] = useState(localStorage.getItem('country') || 'USA');
    const wanted = (COUNTRIES.find((c) => c.name === country) || COUNTRIES[0]).code;
    const [money, setMoney] = useState({ code: 'USD', rate: 1 });

    useEffect(() => {
        let cancelled = false;
        api.get('/currencyRate', { params: { countryCode: wanted } })
            .then((res) => { if (!cancelled) setMoney({ code: res.data.code, rate: res.data.rate }); })
            .catch(() => { if (!cancelled) setMoney({ code: 'USD', rate: 1 }); });
        return () => { cancelled = true; };
    }, [wanted]);

    const setCountry = (name) => {
        localStorage.setItem('country', name);
        setCountryState(name);
    };

    return (
        <CurrencyContext.Provider value={{ country, wanted, code: money.code, rate: money.rate, setCountry }}>
            {children}
        </CurrencyContext.Provider>
    );
};

export const useCurrency = () => useContext(CurrencyContext);

// "63.20 USD"; a price of 0 is shown as "Free"
export const formatMoney = (usd, { code, rate }) => {
    const value = Number(usd) || 0;
    if (value === 0) return 'Free';
    return (value * rate).toFixed(2) + ' ' + code;
};

// Discount logic, same as backend/utils/price.js: Discount is a percentage of Price.
export const discountOf = (course) => {
    const d = Number(course && course.Discount);
    return Number.isFinite(d) && d > 0 ? Math.min(d, 100) : 0;
};
export const priceAfterDiscount = (course) => {
    const price = Number(course && course.Price) || 0;
    return Math.round(price * (100 - discountOf(course))) / 100;
};
