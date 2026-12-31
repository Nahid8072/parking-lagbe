// A stand-in for SSLCommerz, for the browser tests and for trying payments without keys.
// It takes no real money and knows only what the payment-service uses.
//
//   node e2e/gateway.mjs          then http://localhost:9555
//
// Start the payment-service with SSLCZ_BASE_URL=http://host.docker.internal:9555 and any two
// words as SSLCZ_STORE_ID and SSLCZ_STORE_PASSWORD. On Linux, containers reach this computer
// at another address, so set GATEWAY_HOST=0.0.0.0 there.
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const port = Number(process.env.GATEWAY_PORT ?? 9555);
const orders = new Map(); // by tran_id
const page = (body) => `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Stand-in gateway</title>
<style>body{font:16px sans-serif;margin:24px}button{display:block;width:100%;min-height:48px;margin:12px 0;font-size:16px}</style>${body}`;
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const transaction = (o) => ({
  status: o.status, tran_id: o.tran_id, val_id: o.val_id, amount: o.total_amount, currency: 'BDT',
  bank_tran_id: `BANK${o.val_id}`, risk_level: o.risky ? '1' : '0', risk_title: o.risky ? 'Risky' : 'Safe',
});

/** What each button on the payment page does. "back" is where the browser goes. */
const choices = {
  pay: { label: 'Pay', status: 'VALID', notice: true, back: 'success_url' },
  silent: { label: 'Pay, but lose the notice', status: 'VALID', back: 'success_url' },
  stay: { label: 'Pay, but never return', status: 'VALID', notice: true },
  risky: { label: 'Pay with a suspicious card', status: 'VALID', risky: true, notice: true, back: 'success_url' },
  fail: { label: 'Fail', status: 'FAILED', notice: true, back: 'fail_url' },
  cancel: { label: 'Cancel', notice: false, back: 'cancel_url' },
  pretend: { label: 'Return as if paid', back: 'success_url' },
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let text = '';
  for await (const part of req) text += part;
  const q = req.method === 'POST' ? new URLSearchParams(text) : url.searchParams;
  const json = (v) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(v));
  const html = (v, code = 200) => res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' }).end(page(v));
  const order = orders.get(url.pathname.split('/')[2]);

  if (url.pathname === '/gwprocess/v4/api.php') {
    const o = Object.fromEntries(q);
    orders.set(o.tran_id, { ...o, val_id: randomUUID() });
    return json({ status: 'SUCCESS', sessionkey: o.tran_id, GatewayPageURL: `http://localhost:${port}/pay/${o.tran_id}` });
  }
  if (url.pathname === '/validator/api/validationserverAPI.php') {
    const o = [...orders.values()].find((x) => x.val_id === q.get('val_id') && x.status === 'VALID');
    return json(o ? transaction(o) : { status: 'INVALID_TRANSACTION' });
  }
  if (url.pathname === '/validator/api/merchantTransIDvalidationAPI.php') {
    if (q.get('refund_ref_id')) return json({ APIConnect: 'DONE', status: 'refunded' });
    if (q.get('bank_tran_id')) return json({ APIConnect: 'DONE', status: 'success', refund_ref_id: `REF${q.get('bank_tran_id')}` });
    const o = orders.get(q.get('tran_id'));
    const element = o?.status ? [transaction(o)] : [];
    return json({ APIConnect: 'DONE', no_of_trans_found: element.length, element });
  }
  if (order && req.method === 'GET') {
    const buttons = Object.entries(choices).map(([name, c]) => `<button name="choice" value="${name}">${c.label}</button>`).join('');
    return html(`<h1>Stand-in gateway</h1><p>${escape(order.total_amount)} BDT. No real money moves.</p><form method="post">${buttons}</form>`);
  }
  if (order && choices[q.get('choice')]) {
    const c = choices[q.get('choice')];
    if (c.status) Object.assign(order, { status: c.status, risky: c.risky });
    const form = { tran_id: order.tran_id, status: c.status ?? (c.back === 'success_url' ? 'VALID' : 'CANCELLED'), ...(c.status && { val_id: order.val_id }), amount: order.total_amount };
    if (c.notice) await fetch(order.ipn_url, { method: 'POST', body: new URLSearchParams(form) }).catch((e) => console.error('notice not delivered:', e.message));
    if (!c.back) return html('<h1>Paid</h1><p>This page does not send you back.</p>');
    // Like the real one, the browser returns with a form POST.
    const fields = Object.entries(form).map(([k, v]) => `<input type="hidden" name="${k}" value="${escape(v)}">`).join('');
    return html(`<form id="f" method="post" action="${escape(order[c.back])}">${fields}</form><script>document.getElementById('f').submit()</script>`);
  }
  html('<h1>Stand-in gateway</h1><p>It is running.</p>', url.pathname === '/' ? 200 : 404);
}).listen(port, process.env.GATEWAY_HOST ?? '127.0.0.1', () => console.log(`Stand-in gateway at http://localhost:${port}`));
