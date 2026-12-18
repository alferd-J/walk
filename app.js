/* =========================================================
   WALK APPAREL — shared site script
   - Draws the header and footer on every page
   - Runs the shop, product page, cart, checkout, account,
     lookbook and contact form
   - Uses the MySQL database through /api/*.php when the site
     runs on XAMPP; otherwise saves to this browser
   ========================================================= */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso = n => '₱' + Number(n).toLocaleString('en-PH');
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const FREE_SHIP = 2000, SHIP_FEE = 120;
const PAGE = document.body.dataset.page;

/* ---------- product catalog (same rows as the database seed) ---------- */
let PRODUCTS = [
  {id:1, name:'Lowkey 911 Graphic Hoodie', category:'Outerwear', price:1450, old:null, stock:14, isNew:1, img:['hoodie-911.jpg'], desc:'Heavyweight cotton-blend hoodie with an oversized back print. Dropped shoulders and a roomy hood for everyday street wear.'},
  {id:2, name:'Cross Print Wide-Leg Pants', category:'Pants', price:890, old:null, stock:18, isNew:1, img:['cross-pants.jpg'], desc:'Relaxed wide-leg sweatpants with cross patches and a drawstring waist. Soft fleece inside, made to drape over sneakers.'},
  {id:3, name:'Floral Hoop Oversized Tee', category:'Shirts', price:650, old:null, stock:20, isNew:1, img:['hoop-tee.jpg'], desc:'Boxy oversized tee with a hand-drawn floral hoop graphic. 100% combed cotton, garment-washed for a soft, lived-in feel.'},
  {id:4, name:'Band Print Oversized Tee', category:'Shirts', price:450, old:null, stock:16, isNew:0, img:['band-tee.jpg'], desc:'Oversized black tee with a bold front and back print. Unisex fit, ribbed crew neck.'},
  {id:5, name:'Tour Print Long Sleeve', category:'Shirts', price:550, old:null, stock:0, isNew:0, img:['tour-longsleeve.jpg'], desc:'Black long sleeve with a tour-style front print and sleeve text. Midweight cotton jersey.'},
  {id:6, name:'Back Print Hoodie', category:'Outerwear', price:1100, old:null, stock:9, isNew:0, img:['backprint-hoodie.jpg'], desc:'Classic pullover hoodie with a large back graphic and kangaroo pocket. Brushed fleece lining.'},
  {id:7, name:'Brown Zip Hooded Jacket', category:'Outerwear', price:450, old:null, stock:12, isNew:0, img:['hoodie-avif.jpg','zip-jacket.jpg'], desc:'Cropped zip-up jacket in a warm brown with a hood, ribbed cuffs and hem. Easy to layer over tees and henleys.'},
  {id:8, name:'Essential White Tee', category:'Shirts', price:390, old:null, stock:40, isNew:0, img:['tee-white.jpg'], desc:'The everyday white tee. Regular fit, 180gsm cotton that keeps its shape wash after wash.'},
  {id:9, name:'Black Logo Tee', category:'Shirts', price:450, old:null, stock:30, isNew:0, img:['tee-black-logo.jpg'], desc:'Black regular-fit tee with a small chest logo. Soft, breathable and easy to pair.'},
  {id:10, name:'Chambray Woven Shirt', category:'Shirts', price:650, old:null, stock:15, isNew:0, img:['chambray-shirt.jpg'], desc:'Light chambray button-up with a fine dot pattern. Wear it buttoned or open over a tee.'},
  {id:11, name:'Classic Dark Jeans', category:'Pants', price:1800, old:null, stock:12, isNew:0, img:['jeans-dark.jpg'], desc:'Straight-leg jeans in a dark rinse. Sturdy 13oz denim with a little stretch for comfort.'},
  {id:12, name:'Raw Denim Jeans', category:'Pants', price:1650, old:null, stock:8, isNew:0, img:['jeans-raw.jpg'], desc:'Unwashed raw denim that fades with you. Slim straight fit, button fly.'},
  {id:13, name:'Leather Biker Jacket', category:'Outerwear', price:2850, old:null, stock:5, isNew:1, img:['leather-jacket.jpg','lb-leather.jpg'], desc:'Faux-leather biker jacket with asymmetric zip, snap lapels and zip pockets. Lined for cooler nights.'},
  {id:14, name:'Rust Bomber Jacket', category:'Outerwear', price:1650, old:2200, stock:7, isNew:0, img:['bomber-rust.jpg'], desc:'Lightweight nylon bomber in rust with ribbed collar, cuffs and hem. Sleeve utility pocket.'},
  {id:15, name:'Denim Trucker Jacket', category:'Outerwear', price:1950, old:null, stock:6, isNew:0, img:['denim-jacket.jpg'], desc:'Classic trucker jacket in deep indigo with a corduroy collar and chest pockets.'},
  {id:16, name:'White Crewneck Sweatshirt', category:'Shirts', price:980, old:1200, stock:10, isNew:0, img:['crewneck-white.jpg'], desc:'Clean white crewneck in loopback cotton. Relaxed fit with ribbed trims.'},
  {id:17, name:'White Trucker Cap', category:'Accessories', price:350, old:null, stock:25, isNew:0, img:['cap-white.jpg'], desc:'Structured trucker cap with mesh back and adjustable snap strap.'},
  {id:18, name:'Everyday Backpack', category:'Accessories', price:1250, old:null, stock:11, isNew:0, img:['backpack.jpg'], desc:'Water-resistant navy backpack with a padded laptop sleeve and front zip pocket.'},
  {id:19, name:'Knit Beanie', category:'Accessories', price:390, old:null, stock:20, isNew:0, img:['beanie-flatlay.jpg'], desc:'Chunky rib-knit beanie in rust. Soft acrylic-wool blend, one size.'}
];
const CATS = ['Shirts','Outerwear','Pants','Accessories'];
const sizesFor = p => p.category === 'Accessories' ? ['One size'] : p.category === 'Pants' ? ['28','30','32','34','36'] : ['S','M','L','XL'];
const img = f => String(f).startsWith('uploads/') || String(f).startsWith('http') ? f : 'img/' + f;
const prod = id => PRODUCTS.find(p => p.id === +id);

/* ---------- state + storage ---------- */
let SERVER = false, me = null, ORDERS = [];
async function api(path, body) {
  const r = await fetch('api/' + path, {method: body ? 'POST' : 'GET', headers: {'Content-Type':'application/json'}, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined});
  let d; try { d = await r.json(); } catch (e) { throw {error: 'Server error (' + r.status + ')'}; }
  if (!r.ok || d.error) throw d;
  return d;
}
async function hash(pw, salt) {
  const data = new TextEncoder().encode(salt + ':' + pw);
  try { const b = await crypto.subtle.digest('SHA-256', data); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join(''); }
  catch (e) { let h = 5381; for (const c of data) h = ((h * 33) ^ c) >>> 0; return 'x' + h.toString(16); }
}
const cartKey = () => 'fc_cart_' + (me ? me.id : 'guest');
let cart = [];
const loadCart = () => { cart = LS.get(cartKey(), []); };
let pushT;
function saveCart() {
  LS.set(cartKey(), cart);
  if (SERVER && me) { clearTimeout(pushT); pushT = setTimeout(() => api('cart.php', {items: cart}).catch(() => {}), 300); }
  badge(true);
}
const cartCount = () => cart.reduce((a, i) => a + i.qty, 0);
const stockOf = p => { const o = SERVER ? null : LS.get('fc_stock', {})[p.id]; return o ?? p.stock; };

async function boot() {
  if (location.protocol.startsWith('http')) {
    try {
      const d = await api('bootstrap.php');
      if (d.server) { SERVER = true; PRODUCTS = d.products; me = d.me; ORDERS = d.orders || []; if (me) LS.set('fc_cart_' + me.id, d.cart || []); }
    } catch (e) {}
  }
  if (!SERVER) {
    // demo account for the browser-only version
    const users = LS.get('fc_users', null);
    if (!users) { const salt = 'demo'; LS.set('fc_users', [{id:'u1', name:'Demo Shopper', email:'demo@walk.apparel', phone:'09171234567', salt, hash: await hash('demo1234', salt), joined:'2025-06-01'}]); }
    const sid = LS.get('fc_session', null);
    me = (LS.get('fc_users', [])).find(u => u.id === sid) || null;
    ORDERS = (LS.get('fc_orders', [])).filter(o => me && o.userId === me.id);
  }
  loadCart();
}

/* ---------- icons ---------- */
const I = {
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15z"/><path d="M5 19 13 11"/></svg>',
  ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h12a4 4 0 0 1 0 8H8"/><path d="m8 5-4 4 4 4"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.5V11H7v4h3v9h4v-9h3l1-4h-4V8.8c0-.5.3-.8 1-.8z"/></svg>',
  ig: '<svg viewBox="0 0 24 24"><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm5-8.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zM12 2c-2.7 0-3 0-4.1.1C4.3 2.3 2.3 4.3 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.2 3.6 2.2 5.6 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.6-.2 5.6-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.2-3.6-2.2-5.6-5.8-5.8C15 2 14.7 2 12 2zm0 1.8c2.7 0 3 0 4 .1 2.6.1 3.9 1.4 4 4 .1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.6-1.4 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.6-.1-3.9-1.4-4-4-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-2.6 1.4-3.9 4-4 1-.1 1.3-.1 4-.1z"/></svg>',
  tt: '<svg viewBox="0 0 24 24"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/></svg>'
};

/* ---------- header + footer ---------- */
function header() {
  const L = [['index.html','Home','home'],['shop.html','Shop','shop'],['lookbook.html','Lookbook','lookbook'],['about.html','About','about'],['contact.html','Contact','contact']];
  const active = PAGE === 'product' ? 'shop' : PAGE;
  $('#site-header').outerHTML = `
  <div class="announce">Free shipping on orders over ${peso(FREE_SHIP)} · 30-day easy returns</div>
  <header class="site-header" id="hdr"><div class="container">
    <a class="logo" href="index.html" aria-label="WALK Apparel home"><img src="img/logo-mark.png" alt=""><span><b>WALK</b><small>APPAREL</small></span></a>
    <nav class="nav" id="nav" aria-label="Main">${L.map(([h,t,k]) => `<a href="${h}" class="${active===k?'active':''}">${t}</a>`).join('')}</nav>
    <div class="hdr-right">
      <a class="icon-btn" href="shop.html#search" aria-label="Search">${I.search}</a>
      ${me ? `<a class="acct" href="account.html"><span class="av">${esc(me.name[0]||'U')}</span><span>${esc(me.name.split(' ')[0])}</span></a>` : `<a class="icon-btn" href="account.html" aria-label="Account">${I.user}</a>`}
      <a class="icon-btn" href="cart.html" aria-label="Cart">${I.bag}<b class="badge" id="badge"></b></a>
      <button class="icon-btn burger" id="burger" aria-label="Menu">${I.menu}</button>
    </div>
  </div></header>`;
}
function footer() {
  $('#site-footer').outerHTML = `
  <footer class="site-footer"><div class="container">
    <div class="ft">
      <div><a class="logo" href="index.html"><img src="img/logo-mark.png" alt=""><span><b>WALK</b><small>APPAREL</small></span></a>
        <p style="margin-top:16px">Minimal, sustainable, and made to wear. Clean design, everyday comfort and responsible craftsmanship from Cagayan De Oro City.</p>
        <div class="socials"><a href="https://facebook.com" aria-label="Facebook">${I.fb}</a><a href="https://instagram.com" aria-label="Instagram">${I.ig}</a><a href="https://tiktok.com" aria-label="TikTok">${I.tt}</a></div></div>
      <div><h4>Shop</h4>${CATS.map(c => `<a href="shop.html?cat=${encodeURIComponent(c)}">${c}</a>`).join('')}<a href="shop.html?cat=Sale">Sale</a></div>
      <div><h4>Brand</h4><a href="about.html">About us</a><a href="lookbook.html">Lookbook</a><a href="contact.html">Contact</a></div>
      <div><h4>Help</h4><a href="account.html">My account</a><a href="cart.html">Cart</a><a href="contact.html">hello@walk.apparel</a><a href="contact.html">Cagayan De Oro City</a></div>
    </div>
    <div class="ft-bottom"><span>© ${new Date().getFullYear()} WALK Apparel — Made with care.</span><span>Some photos from Unsplash.</span></div>
  </div></footer>
  <div class="toast" id="toast" role="status"></div>`;
}
function badge(bump) {
  const b = $('#badge'); if (!b) return;
  const n = cartCount(); b.textContent = n || '';
  if (bump && n) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}
let toastT;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }

/* ---------- product card ---------- */
function card(p) {
  const out = stockOf(p) <= 0;
  return `<article class="product reveal"><div class="media">
    <a class="ph" href="product.html?id=${p.id}">
      ${out ? '<span class="chip out">Sold out</span>' : p.old ? `<span class="chip sale">-${Math.round((1 - p.price / p.old) * 100)}%</span>` : p.isNew ? '<span class="chip">New</span>' : ''}
      <img src="${img(p.img[0])}" alt="${esc(p.name)}" loading="lazy">
      ${p.img[1] ? `<img class="alt" src="${img(p.img[1])}" alt="" loading="lazy">` : ''}
    </a>
    <div class="quick">${out ? '<button class="btn" disabled>Sold out</button>' : `<button class="btn" data-quick="${p.id}">Quick add · ${esc(sizesFor(p)[sizesFor(p).length > 1 ? 1 : 0])}</button>`}</div></div>
    <div class="info"><div><h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3><div class="cat-name">${esc(p.category)}</div></div>
    <div class="price">${p.old ? `<s>${peso(p.old)}</s>` : ''}${peso(p.price)}</div></div>
  </article>`;
}
function addToCart(id, size, qty, src) {
  const p = prod(id); if (!p) return;
  const have = cart.filter(i => i.id === p.id).reduce((a, i) => a + i.qty, 0);
  if (have + qty > stockOf(p)) { toast(`Only ${stockOf(p)} left of ${esc(p.name)}`); return; }
  const it = cart.find(i => i.id === p.id && i.size === size);
  if (it) it.qty += qty; else cart.push({id: p.id, size, qty});
  saveCart(); fly(src);
  toast(`Added <b>${esc(p.name)}</b> (${esc(size)}) <a href="cart.html">View cart</a>`);
}

/* ---------- pages ---------- */
function pageHome() {
  const fresh = PRODUCTS.filter(p => p.isNew).concat(PRODUCTS.filter(p => !p.isNew)).slice(0, 4);
  $('#new-arrivals').innerHTML = fresh.map(card).join('');
  $('#best').innerHTML = PRODUCTS.filter(p => !p.isNew && stockOf(p) > 0).slice(3, 7).map(card).join('');
}

function pageShop() {
  const q = new URLSearchParams(location.search);
  let f = {cat: q.get('cat') || 'All', sort: 'featured', text: ''};
  const counts = c => c === 'All' ? PRODUCTS.length : c === 'Sale' ? PRODUCTS.filter(p => p.old).length : PRODUCTS.filter(p => p.category === c).length;
  $('#pills').innerHTML = ['All', ...CATS, 'Sale'].map(c => `<button data-cat="${c}" class="${f.cat===c?'on':''}">${c} <span class="muted">${counts(c)}</span></button>`).join('');
  function draw() {
    let l = PRODUCTS.filter(p => f.cat === 'All' || (f.cat === 'Sale' ? p.old : p.category === f.cat));
    const t = f.text.trim().toLowerCase();
    if (t) l = l.filter(p => (p.name + ' ' + p.category + ' ' + p.desc).toLowerCase().includes(t));
    if (f.sort === 'low') l.sort((a, b) => a.price - b.price);
    if (f.sort === 'high') l.sort((a, b) => b.price - a.price);
    if (f.sort === 'new') l.sort((a, b) => b.isNew - a.isNew || b.id - a.id);
    $('#count').textContent = l.length + (l.length === 1 ? ' product' : ' products');
    $('#grid').innerHTML = l.length ? l.map(card).join('') : '<div class="empty">No products match. Try another category or search.</div>';
    reveal();
  }
  $('#pills').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; f.cat = b.dataset.cat; $$('#pills button').forEach(x => x.classList.toggle('on', x === b)); history.replaceState(null, '', f.cat === 'All' ? 'shop.html' : 'shop.html?cat=' + encodeURIComponent(f.cat)); draw(); });
  $('#sort').addEventListener('change', e => { f.sort = e.target.value; draw(); });
  $('#q').addEventListener('input', e => { f.text = e.target.value; draw(); });
  if (location.hash === '#search') $('#q').focus();
  draw();
}

function pageProduct() {
  const p = prod(new URLSearchParams(location.search).get('id'));
  if (!p) { $('#pdp').innerHTML = '<div class="done"><h1>Product not found</h1><a class="btn" href="shop.html">Back to shop</a></div>'; return; }
  document.title = p.name + " — WALK Apparel";
  const sizes = sizesFor(p), out = stockOf(p) <= 0;
  let size = sizes.length === 1 ? sizes[0] : null, qty = 1;
  const views = p.img.length > 1 ? p.img : [p.img[0], p.img[0]];
  $('#pdp').innerHTML = `
  <div class="crumbs"><a href="shop.html">Shop</a> / <a href="shop.html?cat=${encodeURIComponent(p.category)}">${esc(p.category)}</a> / ${esc(p.name)}</div>
  <div class="pdp">
    <div><div class="gallery-main"><img id="main" src="${img(views[0])}" alt="${esc(p.name)}"></div>
      <div class="thumbs">${views.map((v, i) => `<button data-v="${esc(img(v))}" data-i="${i}" class="${i?'':'on'}" aria-label="View ${i+1}"><img src="${img(v)}" alt="" style="${p.img.length === 1 && i ? 'transform:scale(1.6)' : ''}"></button>`).join('')}</div></div>
    <div class="pdp-info">
      <p class="eyebrow">${esc(p.category)}${p.isNew ? ' · New arrival' : ''}</p>
      <h1>${esc(p.name)}</h1>
      <div class="price">${p.old ? `<s>${peso(p.old)}</s>` : ''}${peso(p.price)}</div>
      <p class="desc">${esc(p.desc)}</p>
      <div class="opt-label"><span>Size${size ? ': ' + esc(size) : ''}</span>${sizes.length > 1 ? '<span class="muted">True to size</span>' : ''}</div>
      <div class="sizes" id="sizes">${sizes.map(s => `<button data-s="${esc(s)}" class="${s===size?'on':''}">${esc(s)}</button>`).join('')}</div>
      <small class="err" id="size-err"></small>
      <div class="buy-row">
        <div class="qty"><button data-q="-1" aria-label="Less">–</button><span id="qty">1</span><button data-q="1" aria-label="More">+</button></div>
        <button class="btn" style="flex:1" id="add" ${out ? 'disabled' : ''}>${out ? 'Sold out' : 'Add to cart'}</button>
      </div>
      <p class="stock-note">${out ? 'This item is sold out.' : stockOf(p) <= 5 ? `Only ${stockOf(p)} left in stock` : 'In stock, ready to ship'}</p>
      <div class="perks">
        <div>${I.truck}<span>Free shipping on orders over ${peso(FREE_SHIP)}, otherwise ${peso(SHIP_FEE)}</span></div>
        <div>${I.leaf}<span>Eco-friendly materials and ethical production</span></div>
        <div>${I.ret}<span>30-day hassle-free returns</span></div>
      </div>
    </div>
  </div>`;
  $('#related').innerHTML = PRODUCTS.filter(x => x.category === p.category && x.id !== p.id).slice(0, 4).map(card).join('');
  $('.thumbs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('.thumbs button').forEach(x => x.classList.toggle('on', x === b)); const m = $('#main'); m.src = b.dataset.v; m.style.transform = p.img.length === 1 && +b.dataset.i ? 'scale(1.6)' : ''; });
  $('#sizes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; size = b.dataset.s; $$('#sizes button').forEach(x => x.classList.toggle('on', x === b)); $('.opt-label span').textContent = 'Size: ' + size; $('#size-err').textContent = ''; });
  $('.qty').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; qty = Math.max(1, Math.min(Math.max(1, stockOf(p)), qty + +b.dataset.q)); $('#qty').textContent = qty; });
  $('#add').addEventListener('click', () => { if (!size) { $('#size-err').textContent = 'Please choose a size'; return; } addToCart(p.id, size, qty, $('#main')); });
}

function cartTotals() {
  const sub = cart.reduce((a, i) => { const p = prod(i.id); return a + (p ? p.price * i.qty : 0); }, 0);
  const ship = sub === 0 || sub >= FREE_SHIP ? 0 : SHIP_FEE;
  return {sub, ship, total: sub + ship};
}
function pageCart() {
  cart = cart.filter(i => prod(i.id));
  const box = $('#cart');
  if (!cart.length) { box.innerHTML = `<div class="done"><div class="check">${I.bag}</div><h1>Your cart is empty</h1><p class="muted">Find something you love in the shop.</p><a class="btn" href="shop.html" style="margin-top:20px">Start shopping <span class="arr">→</span></a></div>`; $('.check svg').style.width = '34px'; return; }
  const t = cartTotals(), left = Math.max(0, FREE_SHIP - t.sub);
  box.innerHTML = `<div class="cart-wrap">
    <div><h2 style="font-size:24px">${cartCount()} item${cartCount() > 1 ? 's' : ''}</h2>
    ${cart.map((i, k) => { const p = prod(i.id); return `<div class="cart-item">
      <a href="product.html?id=${p.id}"><img src="${img(p.img[0])}" alt=""></a>
      <div><h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3><div class="meta">Size ${esc(i.size)} · ${peso(p.price)}</div>
        <div class="qty"><button data-k="${k}" data-d="-1" aria-label="Less">–</button><span>${i.qty}</span><button data-k="${k}" data-d="1" aria-label="More">+</button></div></div>
      <div class="right"><b>${peso(p.price * i.qty)}</b><button class="link-btn" data-rm="${k}">Remove</button></div></div>`; }).join('')}
    </div>
    <form class="summary" id="checkout" novalidate>
      <h2>Order summary</h2>
      <div class="row"><span>Subtotal</span><span>${peso(t.sub)}</span></div>
      <div class="row"><span>Shipping</span><span>${t.ship ? peso(t.ship) : 'Free'}</span></div>
      <div class="ship-bar"><i style="width:${Math.min(100, t.sub / FREE_SHIP * 100)}%"></i></div>
      <div class="ship-note">${left ? `Add ${peso(left)} more for free shipping` : 'You get free shipping'}</div>
      <div class="row total"><span>Total</span><span>${peso(t.total)}</span></div>
      <h3 style="font-size:17px;margin:24px 0 14px">Delivery details</h3>
      <div class="field"><label for="c-name">Full name</label><input id="c-name" autocomplete="name" value="${esc(me?.name || '')}"><small class="err" data-e="c-name"></small></div>
      <div class="two"><div class="field"><label for="c-email">Email</label><input id="c-email" type="email" autocomplete="email" value="${esc(me?.email || '')}"><small class="err" data-e="c-email"></small></div>
      <div class="field"><label for="c-phone">Phone</label><input id="c-phone" type="tel" autocomplete="tel" value="${esc(me?.phone || '')}" placeholder="09XXXXXXXXX"><small class="err" data-e="c-phone"></small></div></div>
      <div class="field"><label for="c-addr">Address</label><input id="c-addr" autocomplete="street-address" placeholder="House no., street, barangay, city"><small class="err" data-e="c-addr"></small></div>
      <div class="pay-opts"><label><input type="radio" name="pay" value="Cash on Delivery" checked> Cash on Delivery</label><label><input type="radio" name="pay" value="GCash"> GCash</label></div>
      <button class="btn full">Place order · ${peso(t.total)}</button>
      <small class="err" data-e="c-stock"></small>
      ${me ? '' : '<p class="muted" style="font-size:13px;margin:12px 0 0;text-align:center"><a href="account.html" style="text-decoration:underline">Log in</a> to save this order to your account.</p>'}
    </form></div>`;
}
function setErr(form, errs) {
  $$('.err', form).forEach(e => e.textContent = '');
  let first = null;
  for (const [k, m] of Object.entries(errs)) { const e = $(`[data-e="${k}"]`, form); if (e) e.textContent = m; first = first || document.getElementById(k); }
  if (first && first.focus) first.focus();
  return !Object.keys(errs).length;
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, PHONE = /^(09\d{9}|\+639\d{9})$/;
async function placeOrder(form) {
  const v = id => (document.getElementById(id).value || '').trim();
  const phone = v('c-phone').replace(/[\s-]/g, ''), e = {};
  if (!v('c-name')) e['c-name'] = 'Full name is required';
  if (!EMAIL.test(v('c-email'))) e['c-email'] = 'Enter a valid email';
  if (!PHONE.test(phone)) e['c-phone'] = 'Use 09XXXXXXXXX';
  if (!v('c-addr')) e['c-addr'] = 'Address is required';
  for (const i of cart) { const p = prod(i.id); const n = cart.filter(x => x.id === i.id).reduce((a, x) => a + x.qty, 0); if (n > stockOf(p)) e['c-stock'] = stockOf(p) ? `Only ${stockOf(p)} left of ${p.name}` : `${p.name} is sold out — please remove it`; }
  if (!setErr(form, e)) return;
  const data = {name: v('c-name'), email: v('c-email'), phone, address: v('c-addr'), pay: form.pay.value, items: cart};
  let no;
  if (SERVER) {
    try { const r = await api('orders.php', data); no = r.order_no; } catch (x) { setErr(form, {[x.field || 'c-stock']: x.error || 'Could not place order'}); return; }
  } else {
    const all = LS.get('fc_orders', []), t = cartTotals(), stock = LS.get('fc_stock', {});
    no = 'FC-' + (1001 + all.length);
    all.push({no, userId: me ? me.id : null, ...data, items: cart.map(i => ({...i, name: prod(i.id).name, price: prod(i.id).price, img: prod(i.id).img[0]})), subtotal: t.sub, shipping: t.ship, total: t.total, status: 'Processing', date: new Date().toLocaleDateString('en-PH', {month:'short', day:'numeric', year:'numeric'})});
    cart.forEach(i => { stock[i.id] = stockOf(prod(i.id)) - i.qty; });
    LS.set('fc_orders', all); LS.set('fc_stock', stock);
  }
  cart = []; saveCart();
  $('#cart').innerHTML = `<div class="done"><div class="check">✓</div><h1>Thank you for your order!</h1><p class="muted">We'll message ${esc(data.email)} when it ships.</p><div class="order-no">${esc(no)}</div><br><a class="btn" href="shop.html">Continue shopping</a> ${me ? '<a class="btn ghost" href="account.html">View my orders</a>' : ''}</div>`;
  scrollTo(0, 0);
}

function pageLookbook() {
  const shots = [['lb-leather.jpg','Leather Biker Jacket',13],['hoodie-911.jpg','Lowkey 911 Hoodie',1],['lb-camel.jpg','Camel layers',0],['cross-pants.jpg','Cross Print Pants',2],['lb-red.jpg','Weekend red',0],['hoodie-avif.jpg','Brown Zip Jacket',7],['lb-pink.jpg','Graphic tee + denim',0],['hoop-tee.jpg','Floral Hoop Tee',3],['lb-yellow.jpg','Colour block',0],['lb-coat.jpg','City coat',0],['band-tee.jpg','Band Print Tee',4],['lb-orange.jpg','Warm knit',0],['rack-neutral.jpg','Neutral rail',0],['lb-teal.jpg','Wide stripes',0]];
  $('#masonry').innerHTML = shots.map(([f, c, id], i) => `<figure class="reveal" data-i="${i}"><img src="img/${f}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}${id ? ' · Shop' : ''}</figcaption></figure>`).join('');
  const lb = $('#lightbox'); let cur = 0;
  const show = i => { cur = (i + shots.length) % shots.length; $('#lb-img').src = 'img/' + shots[cur][0]; $('#lb-img').alt = shots[cur][1]; lb.classList.add('open'); };
  $('#masonry').addEventListener('click', e => { const f = e.target.closest('figure'); if (f) show(+f.dataset.i); });
  $('.lb-close').onclick = () => lb.classList.remove('open');
  $('.lb-prev').onclick = () => show(cur - 1);
  $('.lb-next').onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.classList.remove('open'); });
  addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') lb.classList.remove('open'); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
}

function pageContact() {
  const f = $('#contact-form');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const v = id => (document.getElementById(id).value || '').trim(), er = {};
    if (!v('m-name')) er['m-name'] = 'Please enter your name';
    if (!EMAIL.test(v('m-email'))) er['m-email'] = 'Enter a valid email';
    if (v('m-msg').length < 10) er['m-msg'] = 'Message should be at least 10 characters';
    if (!setErr(f, er)) return;
    const data = {name: v('m-name'), email: v('m-email'), subject: v('m-subject'), message: v('m-msg')};
    try { if (SERVER) await api('contact.php', data); else { const m = LS.get('fc_messages', []); m.push({...data, at: new Date().toISOString()}); LS.set('fc_messages', m); } }
    catch (x) { setErr(f, {[x.field || 'm-msg']: x.error || 'Could not send'}); return; }
    $('#form-ok').textContent = `Thanks, ${data.name}! Your message was saved — we usually reply within 1–2 days.`;
    f.reset();
  });
  if (me) { $('#m-name').value = me.name; $('#m-email').value = me.email; }
}

function pageAccount() {
  const box = $('#account');
  if (me) {
    box.innerHTML = `<div class="acct-wrap">
      <aside class="profile"><div class="big-av">${esc(me.name[0] || 'U')}</div><h2>${esc(me.name)}</h2><p>${esc(me.email)}</p><p>${esc(me.phone || '')}</p><button class="btn ghost full" id="logout" style="margin-top:20px">Log out</button></aside>
      <section><h2 style="font-size:28px;margin-bottom:18px">My orders</h2>
      ${ORDERS.length ? ORDERS.slice().reverse().map(o => `<div class="order"><div class="order-head"><div><b>${esc(o.no)}</b><div class="muted" style="font-size:13px">${esc(o.date)} · ${esc(o.pay)}</div></div><div style="text-align:right"><span class="status ${esc(o.status)}">${esc(o.status)}</span><div style="font-weight:700;margin-top:6px">${peso(o.total)}</div></div></div>
        <div class="order-items">${o.items.map(i => `<img src="${img(i.img)}" alt="${esc(i.name)}" title="${esc(i.name)} · ${esc(i.size)} × ${i.qty}">`).join('')}</div></div>`).join('') : '<div class="empty">No orders yet. <a href="shop.html" style="text-decoration:underline">Start shopping</a></div>'}
      </section></div>`;
    $('#logout').onclick = async () => { if (SERVER) await api('auth.php', {action: 'logout'}).catch(() => {}); else LS.set('fc_session', null); location.reload(); };
    return;
  }
  let mode = 'login';
  const draw = () => {
    box.innerHTML = `<form class="auth-box" id="auth" novalidate>
      <div class="tabs"><button type="button" data-m="login" class="${mode==='login'?'on':''}">Log in</button><button type="button" data-m="register" class="${mode==='register'?'on':''}">Create account</button></div>
      ${mode === 'register' ? `<div class="field"><label for="a-name">Full name</label><input id="a-name" autocomplete="name"><small class="err" data-e="a-name"></small></div>
      <div class="field"><label for="a-phone">Phone</label><input id="a-phone" type="tel" autocomplete="tel" placeholder="09XXXXXXXXX"><small class="err" data-e="a-phone"></small></div>` : ''}
      <div class="field"><label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email"><small class="err" data-e="a-email"></small></div>
      <div class="field"><label for="a-pass">Password</label><input id="a-pass" type="password" autocomplete="${mode==='login'?'current-password':'new-password'}"><small class="err" data-e="a-pass"></small></div>
      ${mode === 'register' ? '<div class="field"><label for="a-pass2">Confirm password</label><input id="a-pass2" type="password" autocomplete="new-password"><small class="err" data-e="a-pass2"></small></div>' : ''}
      <button class="btn full">${mode === 'login' ? 'Log in' : 'Create account'}</button>
      ${mode === 'login' ? '<p class="demo">Demo account: demo@walk.apparel / demo1234</p>' : ''}
    </form>`;
    $$('.tabs button').forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    $('#auth').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, v = id => (document.getElementById(id)?.value || '').trim(), er = {};
      const email = v('a-email').toLowerCase(), pw = document.getElementById('a-pass').value;
      if (!EMAIL.test(email)) er['a-email'] = 'Enter a valid email';
      if (pw.length < 8) er['a-pass'] = 'Password must be at least 8 characters';
      if (mode === 'register') {
        if (!v('a-name')) er['a-name'] = 'Full name is required';
        if (!PHONE.test(v('a-phone').replace(/[\s-]/g, ''))) er['a-phone'] = 'Use 09XXXXXXXXX';
        if (pw !== document.getElementById('a-pass2').value) er['a-pass2'] = 'Passwords do not match';
      }
      if (!setErr(f, er)) return;
      const guest = LS.get('fc_cart_guest', []);
      if (SERVER) {
        try { await api('auth.php', {action: mode, email, password: pw, name: v('a-name'), phone: v('a-phone').replace(/[\s-]/g, '')}); }
        catch (x) { setErr(f, {[x.field || 'a-pass']: x.error}); return; }
        const d = await api('bootstrap.php'); me = d.me; LS.set('fc_cart_' + me.id, d.cart || []);
      } else {
        const users = LS.get('fc_users', []);
        if (mode === 'login') {
          const u = users.find(x => x.email === email);
          if (!u || await hash(pw, u.salt) !== u.hash) { setErr(f, {'a-pass': 'Incorrect email or password'}); return; }
          me = u;
        } else {
          if (users.some(x => x.email === email)) { setErr(f, {'a-email': 'This email is already registered'}); return; }
          const salt = Math.random().toString(36).slice(2);
          me = {id: 'u' + Date.now().toString(36), name: v('a-name'), email, phone: v('a-phone').replace(/[\s-]/g, ''), salt, hash: await hash(pw, salt), joined: new Date().toISOString().slice(0, 10)};
          users.push(me); LS.set('fc_users', users);
        }
        LS.set('fc_session', me.id);
      }
      loadCart();
      if (guest.length) { guest.forEach(g => { const it = cart.find(i => i.id === g.id && i.size === g.size); if (it) it.qty += g.qty; else cart.push(g); }); LS.set('fc_cart_guest', []); saveCart(); if (SERVER) { clearTimeout(pushT); await api('cart.php', {items: cart}).catch(() => {}); } }
      location.href = new URLSearchParams(location.search).get('next') || 'account.html';
    });
  };
  draw();
}

function newsletter() {
  const f = $('#news-form'); if (!f) return;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const em = $('#news-email').value.trim(), msg = $('#news-msg');
    if (!EMAIL.test(em)) { msg.textContent = 'Please enter a valid email.'; return; }
    try { if (SERVER) await api('subscribe.php', {email: em}); else { const s = LS.get('fc_subs', []); if (!s.includes(em)) s.push(em); LS.set('fc_subs', s); } msg.textContent = 'You\'re in! ' + em + ' will hear about new drops first.'; f.reset(); }
    catch (x) { msg.textContent = x.error || 'Could not subscribe.'; }
  });
}

/* ---------- effects ---------- */
let io;
function reveal() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { $$('.reveal').forEach(e => e.classList.add('in')); return; }
  io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12, rootMargin: '0px 0px -40px 0px'});
  let n = 0; $$('.reveal:not(.in)').forEach(el => { if (el.dataset.seen) return; el.dataset.seen = 1; el.style.transitionDelay = (n++ % 4) * 80 + 'ms'; io.observe(el); });
}

/* ---------- start ---------- */
document.addEventListener('click', e => {
  const q = e.target.closest('[data-quick]');
  if (q) { const p = prod(q.dataset.quick); const s = sizesFor(p); addToCart(p.id, s[s.length > 1 ? 1 : 0], 1, q.closest('.product')?.querySelector('.ph img')); return; }
  if (e.target.closest('#burger')) { $('#nav').classList.toggle('open'); return; }
  const d = e.target.closest('[data-d]');
  if (d) { const i = cart[+d.dataset.k]; const p = prod(i.id); const n = i.qty + +d.dataset.d; if (n < 1) cart.splice(+d.dataset.k, 1); else if (n > stockOf(p)) { toast(`Only ${stockOf(p)} left`); return; } else i.qty = n; saveCart(); pageCart(); return; }
  const rm = e.target.closest('[data-rm]');
  if (rm) { cart.splice(+rm.dataset.rm, 1); saveCart(); pageCart(); }
});
document.addEventListener('submit', e => { if (e.target.id === 'checkout') { e.preventDefault(); placeOrder(e.target); } });
addEventListener('scroll', () => { const h = $('#hdr'); if (h) h.classList.toggle('scrolled', scrollY > 10); }, {passive: true});

/* ---------- effects ---------- */
const MOTION = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
let loader = null;
try {
  if (MOTION && !sessionStorage.getItem('walk_intro')) {
    sessionStorage.setItem('walk_intro', '1');
    loader = document.createElement('div');
    loader.className = 'loader';
    const pos = [[8,72,1],[52,50,0],[96,28,0],[140,6,0]];
    loader.innerHTML = '<div class="steps">' + pos.map(([x,y,o],i) => `<span class="fp ${o?'o':''}" style="left:${x}px;top:${y}px;animation-delay:${i*.18}s"><i></i><i></i></span>`).join('') + '</div><b>' + 'WALK'.split('').map((c,i) => `<span style="animation-delay:${.8+i*.07}s">${c}</span>`).join('') + '</b><small>APPAREL</small>';
    document.body.appendChild(loader);
  }
} catch (e) {}
function fly(src) {
  const bag = $('#badge')?.parentElement;
  if (!MOTION || !src || !bag || !src.animate) return;
  const a = src.getBoundingClientRect(), b = bag.getBoundingClientRect();
  if (!a.width) return;
  const f = document.createElement('img');
  f.src = src.currentSrc || src.src; f.className = 'fly';
  Object.assign(f.style, {left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px'});
  document.body.appendChild(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  f.animate([{transform: 'none', opacity: 1}, {transform: `translate(${dx * .6}px,${dy * .4 - 60}px) scale(.45)`, opacity: .95, offset: .6}, {transform: `translate(${dx}px,${dy}px) scale(.06)`, opacity: .3}], {duration: 850, easing: 'cubic-bezier(.5,0,.3,1)'}).onfinish = () => f.remove();
}
function effects() {
  // scroll progress + back to top + hero parallax
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  const top = document.createElement('button'); top.className = 'to-top'; top.setAttribute('aria-label', 'Back to top'); top.textContent = '↑'; document.body.appendChild(top);
  top.onclick = () => scrollTo({top: 0, behavior: MOTION ? 'smooth' : 'auto'});
  const main = $('.hero-media .main'), sub = $('.hero-media .sub');
  let ticking = false;
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    top.classList.toggle('show', scrollY > 700);
    if (MOTION && main && scrollY < innerHeight) { main.style.translate = `0 ${scrollY * .08}px`; sub.style.translate = `0 ${-scrollY * .06}px`; }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});
  onScroll();

  // heading line reveal
  $$('.sec-head h2, .page-head h1, .banner h2, .about-grid h2, .news h2, .done h1').forEach(h => {
    if (h.querySelector('.l')) return;
    h.innerHTML = `<span class="l">${h.innerHTML}</span>`; h.classList.add('line');
  });
  if (MOTION && 'IntersectionObserver' in window) {
    const lo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); lo.unobserve(e.target); } }), {threshold: .3});
    $$('.line').forEach(h => lo.observe(h));
  } else $$('.line').forEach(h => h.classList.add('in'));

  // category tiles get an arrow
  $$('.cat').forEach(c => { if (!c.querySelector('.go')) c.insertAdjacentHTML('beforeend', '<span class="go" aria-hidden="true">→</span>'); });

  // count-up hero stats
  if (MOTION) $$('.hero-stats b').forEach(b => {
    const m = b.textContent.match(/^(\D*)([\d,]+)(.*)$/); if (!m || /since/i.test(b.textContent)) return;
    const end = +m[2].replace(/,/g, ''), t0 = performance.now() + 500, dur = 1400;
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3); b.textContent = m[1] + Math.round(end * e).toLocaleString('en-PH') + m[3]; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });

  if (!FINE || !MOTION) return;
  // hero mouse tilt
  const hm = $('.hero-media');
  if (hm) {
    hm.addEventListener('mousemove', e => { const r = hm.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; main.style.rotate = `${-y * 4}deg ${x * 4}deg 0`; hm.querySelector('.tag').style.translate = `${x * -18}px ${y * -18}px`; });
    hm.addEventListener('mouseleave', () => { main.style.rotate = ''; hm.querySelector('.tag').style.translate = ''; });
  }
  // magnetic buttons
  document.addEventListener('mousemove', e => {
    const b = e.target.closest('.btn:not(.full):not(:disabled)');
    $$('.btn.mag').forEach(x => { if (x !== b) { x.style.translate = ''; x.classList.remove('mag'); } });
    if (!b || b.closest('.quick')) return;
    const r = b.getBoundingClientRect(); b.classList.add('mag');
    b.style.translate = `${(e.clientX - r.left - r.width / 2) * .18}px ${(e.clientY - r.top - r.height / 2) * .3}px`;
  });
  // product card tilt + light
  document.addEventListener('mousemove', e => {
    const ph = e.target.closest('.product .ph');
    $$('.product .ph.tilt').forEach(x => { if (x !== ph) { x.style.transform = ''; x.classList.remove('tilt'); } });
    if (!ph) return;
    if (!ph.querySelector('.shine')) ph.insertAdjacentHTML('beforeend', '<span class="shine"></span>');
    const r = ph.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    ph.classList.add('tilt');
    ph.style.transform = `perspective(900px) rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 6}deg)`;
    ph.style.setProperty('--mx', x * 100 + '%'); ph.style.setProperty('--my', y * 100 + '%');
  });
}
function fadeImages(root = document) {
  if (!MOTION) return;
  $$('.ph img, .cat img, .strip img, .masonry img', root).forEach(i => { if (i.complete || i.dataset.f) return; i.dataset.f = 1; i.classList.add('wait'); i.addEventListener('load', () => i.classList.remove('wait'), {once: true}); i.addEventListener('error', () => i.classList.remove('wait'), {once: true}); });
}
new MutationObserver(() => fadeImages()).observe(document.documentElement, {childList: true, subtree: true});

boot().then(() => {
  header(); footer(); badge();
  ({home: pageHome, shop: pageShop, product: pageProduct, cart: pageCart, lookbook: pageLookbook, contact: pageContact, account: pageAccount})[PAGE]?.();
  newsletter();
  reveal();
  effects();
  if (loader) setTimeout(() => { loader.classList.add('done'); setTimeout(() => loader.remove(), 1000); }, 1900);
});
})();
