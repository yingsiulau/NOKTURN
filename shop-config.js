/* Medusa-Backend des Shops. Solange url leer ist, verweist die Kasse auf Etsy.
   key ist der Publishable Key aus dem Admin (Settings → Publishable API Keys), er darf öffentlich sein. */
window.NOKTURN_SHOP={url:'https://nokturn-shop.onrender.com',key:'pk_e271910f8f5746402bf9c716af5bd91d6defa13f4f5cc9aafe95b03dd2d55f3f'};
/* Lokal überschreibt shop-config.local.js die Werte (schreibt `npm run shop` in backend/) */
if(location.hostname==='localhost') document.write('<script src="shop-config.local.js"><\/script>');
