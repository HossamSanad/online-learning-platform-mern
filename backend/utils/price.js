// Price helpers shared by payment, refunds and the tests.
//
// A course keeps its list price in Price (USD) and a promotion in Discount (percent,
// stored as a string by the 2022 code). Promotions never overwrite Price, so removing
// a promotion is just setting Discount back to 0.
const discountPercent = (course) => {
    const d = Number(course && course.Discount);
    if (!Number.isFinite(d) || d < 0) return 0;
    return Math.min(d, 100);
};

// What a trainee pays today, rounded to cents.
const discountedPrice = (course) => {
    const price = Number(course && course.Price) || 0;
    return Math.round(price * (100 - discountPercent(course))) / 100;
};

// 0..100, or null when the value is not a usable percentage
const parseDiscount = (value) => {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    const d = Number(value);
    if (!Number.isFinite(d) || d < 0 || d > 100) return null;
    return d;
};

const escapeRegex = (text) => String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { discountPercent, discountedPrice, parseDiscount, escapeRegex };
