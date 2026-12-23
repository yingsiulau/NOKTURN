/* Medusa-Backend des Shops. Solange url leer ist, verweist die Kasse auf Etsy.
   key ist der Publishable Key aus dem Admin (Settings → Publishable API Keys), er darf öffentlich sein. */
window.NOKTURN_SHOP={url:'',key:''};
/* Lokal überschreibt shop-config.local.js die Werte (schreibt `npm run shop` in backend/) */
if(location.hostname==='localhost') document.write('<script src="shop-config.local.js"><\/script>');
