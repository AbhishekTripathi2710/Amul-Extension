"use strict";
/**
 * @file amulClient.ts
 * @brief Amul Shop API & Web scraping client for product inventory tracking.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAmulStock = checkAmulStock;
async function checkAmulStock(productAlias, pincode) {
    const targetUrl = `https://shop.amul.com/en/product/${productAlias}`;
    const now = new Date();
    try {
        const response = await fetch(targetUrl, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Cache-Control': 'no-cache'
            }
        });
        if (!response.ok) {
            return {
                success: false,
                inStock: false,
                productAlias,
                pincode,
                error: `HTTP status ${response.status} from Amul server`,
                checkedAt: now
            };
        }
        const html = await response.text();
        const isExplicitlyOutOfStock = /out of stock|sold out|currently unavailable|notify me/i.test(html);
        const hasAddToCart = /add to cart|buy now|in stock/i.test(html);
        let price;
        const priceMatch = html.match(/₹\s*([0-9,]+(?:\.[0-9]+)?)/);
        if (priceMatch) {
            price = `₹${priceMatch[1]}`;
        }
        let inStock = false;
        if (hasAddToCart && !isExplicitlyOutOfStock) {
            inStock = true;
        }
        else if (isExplicitlyOutOfStock) {
            inStock = false;
        }
        else {
            inStock = !isExplicitlyOutOfStock;
        }
        return {
            success: true,
            inStock,
            price,
            productAlias,
            pincode: pincode || 'Default/All',
            checkedAt: now
        };
    }
    catch (err) {
        return {
            success: false,
            inStock: false,
            productAlias,
            pincode,
            error: err.message,
            checkedAt: now
        };
    }
}
