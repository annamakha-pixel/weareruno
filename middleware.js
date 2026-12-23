// Password gate for the hidden wedding pages and their images.
// The password lives in the Vercel environment variable WEDDING_PASSWORD.
export const config = {
  matcher: [
    '/na-(.*)',
    '/anya(.*)',
    '/wedding',
    '/wedding/(.*)',
    '/designers',
    '/designers/(.*)',
  ],
};

const COOKIE = 'runo_wedding';
const MAX_AGE = 60 * 60 * 24 * 60;

const normalize = (value) => String(value || '').trim().toUpperCase();

async function tokenFor(password) {
  const data = new TextEncoder().encode('runo-wedding:' + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loginPage(failed) {
  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Вход · RUNO</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@200;800&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100vh;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(20px,4vw,64px);background:#0d0d0d;color:#fff;font:15px/1.6 'IBM Plex Mono',monospace}
.lbl{font-size:12px;font-weight:500;letter-spacing:.08em;text-transform:uppercase}
h1{font:800 clamp(52px,10vw,140px)/.88 'Inter Tight',sans-serif;letter-spacing:-.055em}h1 i{font-style:normal;font-weight:200}
form{display:flex;flex-wrap:wrap;gap:16px;margin-top:40px;max-width:560px}
label{width:100%}
input{flex:1 1 220px;min-width:0;padding:14px 0;background:none;border:0;border-bottom:1px solid #777;border-radius:0;color:#fff;font:inherit;font-size:18px}
input:focus{outline:none;border-color:#fff}
button{padding:14px 28px;background:#fff;color:#0d0d0d;border:0;border-radius:0;font:inherit;font-weight:500;cursor:pointer}
button:focus-visible{outline:2px solid #fff;outline-offset:3px}
.err{width:100%;color:#ff8a70}
</style>
</head>
<body>
<p class="lbl">RUNO</p>
<main>
<h1>Вход <i>по паролю</i></h1>
<form method="post">
<label for="p">Введите пароль, чтобы открыть страницу</label>
<input id="p" name="password" type="password" autocomplete="current-password" required autofocus>
<button type="submit">Открыть</button>
${failed ? '<p class="err" role="alert">Пароль не подошёл, попробуйте ещё раз.</p>' : ''}
</form>
</main>
<p class="lbl">Tbilisi, Georgia</p>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export default async function middleware(request) {
  const password = normalize(process.env.WEDDING_PASSWORD);
  if (!password) return loginPage(false); // stay closed if the variable is missing

  const token = await tokenFor(password);

  if (request.method === 'POST') {
    let entered = '';
    try {
      entered = normalize((await request.formData()).get('password'));
    } catch {
      return loginPage(true);
    }
    if (entered !== password) return loginPage(true);
    return new Response(null, {
      status: 303,
      headers: {
        Location: new URL(request.url).pathname,
        'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
        'Cache-Control': 'no-store',
      },
    });
  }

  const cookies = (request.headers.get('cookie') || '').split(/;\s*/);
  if (cookies.includes(`${COOKIE}=${token}`)) return; // continue to the page
  return loginPage(false);
}
