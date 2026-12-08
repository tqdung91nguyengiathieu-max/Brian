const salt = 'd728252b91ed9f5ff11aeaff011d4b35';
const verifier = '3b78d13b876241545f246c7a91261fd442128bf619c5e7cc54bcf8b8d196a6e8';
const cookie = '__Host-koc_access';
const utf8 = new TextEncoder();
const hex = data => Array.from(new Uint8Array(data), b => b.toString(16).padStart(2, '0')).join('');

async function valid(token) {
    if (!/^[0-9a-f]{64}$/.test(token)) return false;
    return hex(await crypto.subtle.digest('SHA-256', utf8.encode(token))) === verifier;
}

function promptPage(error = false) {
    return new Response(`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mở khóa học KOC | NextGen Academy</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:20px;background:#0b101b;color:#f5f7fa;font:16px/1.5 system-ui,sans-serif}main{width:min(100%,440px);padding:32px;border:1px solid #34415a;border-radius:18px;background:#151e30}small{color:#ffbd41}h1{font-size:26px;line-height:1.3}label{display:block;margin-top:24px}input,button{width:100%;padding:13px;border-radius:8px;font:inherit}input{margin:6px 0 14px;border:1px solid #77849a}button{background:#ffc04a;font-weight:700;border:0;cursor:pointer}a{display:inline-block;margin-top:18px;color:#b3ccff}[role=alert]{color:#ffc3ac}</style>
<main><small>NextGen Academy</small><h1>KOC Tài Chính Số – Nguồn Thu Thứ 2 Cho Người Đi Làm</h1><form method="post"><label for="password">Mật khẩu khóa học</label><input id="password" name="password" type="password" autocomplete="current-password" maxlength="256" required autofocus>${error ? '<p role="alert">Mật khẩu chưa đúng. Bạn nhập lại nhé.</p>' : ''}<button>Vào học</button></form><a href="/course.html?course=forex-ib">Quay lại giới thiệu khóa học</a></main></html>`, {status:error ? 401 : 200, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}});
}

export default async function middleware(request) {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);
    const isPlayer = /^\/learn(?:\.html)?\/?$/.test(pathname);
    if (isPlayer && url.searchParams.get('course') !== 'forex-ib') return;
    if (!isPlayer && !pathname.startsWith('/content/private/') && !pathname.startsWith('/assets/videos/ib-')) return;

    const token = (request.headers.get('cookie') || '').split(';').map(v => v.trim()).find(v => v.startsWith(cookie + '='))?.slice(cookie.length + 1) || '';
    if (await valid(token)) return;
    if (!isPlayer) return new Response(null, {status:401,headers:{'Cache-Control':'private, no-store'}});
    if (request.method !== 'POST') return promptPage();
    if (request.headers.get('origin') !== url.origin) return new Response(null, {status:403});
    const password = (await request.formData()).get('password');
    if (typeof password !== 'string' || password.length > 256) return promptPage(true);
    const key = await crypto.subtle.importKey('raw', utf8.encode(password), 'PBKDF2', false, ['deriveBits']);
    const derived = hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:utf8.encode(salt),iterations:100000},key,256));
    if (!await valid(derived)) return promptPage(true);
    return new Response(null, {status:303,headers:{Location:url.pathname + url.search,'Cache-Control':'private, no-store','Set-Cookie':cookie+'='+derived+'; Path=/; Secure; HttpOnly; SameSite=Lax'}});
}

export const config = {matcher:['/learn','/learn.html','/content/private/:path*','/assets/videos/:path*']};
