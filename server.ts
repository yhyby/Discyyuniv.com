import crypto from 'node:crypto';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  consumeOAuthState,
  createOAuthState,
  deleteInstagramSession,
  getInstagramSession,
  getRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveInstagramSession,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
} from './server/oauthHelpers.ts';

const INSTAGRAM_AUTHORIZE_URL = 'https://api.instagram.com/oauth/authorize';
const INSTAGRAM_TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
const INSTAGRAM_GRAPH_ME_URL = 'https://graph.instagram.com/me';
const INSTAGRAM_SCOPE = 'instagram_business_basic';

const app = express();
// Nginx terminates TLS upstream and forwards X-Forwarded-Proto: https.
app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// 1. Return Instagram's authorization URL and set browser-bound state nonce cookie
app.get('/api/auth/instagram/url', (_req, res) => {
  const clientId = process.env['INSTAGRAM_CLIENT_ID'];
  const clientSecret = process.env['INSTAGRAM_CLIENT_SECRET'];
  if (!clientId || !clientSecret) {
    res.status(503).json({
      configured: false,
      error:
        'Instagram login needs INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET configured in Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: INSTAGRAM_SCOPE,
    state,
  });

  res.json({ url: `${INSTAGRAM_AUTHORIZE_URL}?${params.toString()}` });
});

// 2. OAuth callback handler — registered both with and without trailing slash
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const rawCode = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  // Instagram appends "#_" to authorization codes on redirect; strip it safely.
  const code = rawCode ? rawCode.replace(/#_$/, '') : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
    return;
  }

  const clientId = process.env['INSTAGRAM_CLIENT_ID'] || '';
  const clientSecret = process.env['INSTAGRAM_CLIENT_SECRET'] || '';
  if (!clientId || !clientSecret) {
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Instagram credentials are not configured'));
    return;
  }

  try {
    const tokenResp = await fetch(INSTAGRAM_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: getRedirectUri('/auth/callback'),
        code,
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      user_id?: string | number;
      error_message?: string;
    };

    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_message || 'Token exchange failed');
    }

    let igId = String(tokenData.user_id || '');
    let igUsername = igId ? `ig_${igId.slice(-6)}` : 'instagram_user';

    try {
      const profileUrl = new URL(INSTAGRAM_GRAPH_ME_URL);
      profileUrl.searchParams.set('fields', 'id,username');
      profileUrl.searchParams.set('access_token', tokenData.access_token);
      const profileResp = await fetch(profileUrl.toString(), {
        headers: { Accept: 'application/json' },
      });
      if (profileResp.ok) {
        const profileData = (await profileResp.json()) as {
          id?: string;
          username?: string;
        };
        if (profileData.id) igId = String(profileData.id);
        if (profileData.username) igUsername = String(profileData.username).slice(0, 60);
      }
    } catch {
      // Fall back to tokenData.user_id if profile lookup times out
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveInstagramSession(sessionId, tokenData.access_token, {
      id: igId,
      username: igUsername,
    });

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Instagram OAuth callback error:', err);
    // Avoid 502/503/504: AI Studio's Nginx proxy intercepts them with warmup.html.
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Instagram token exchange failed'));
  }
});

// 3. Return current Instagram session status (never exposes access tokens)
app.get('/api/auth/instagram/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getInstagramSession(sid);
  if (!session) {
    res.json({ connected: false, user: null });
    return;
  }
  res.json({
    connected: true,
    user: {
      id: session.user.id,
      username: session.user.username,
    },
  });
});

// 4. Logout endpoint — enforce exact Origin header on SameSite=None cookie mutations
app.post('/api/auth/instagram/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteInstagramSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
