/**
 * AWS Lambda: Weather (Current conditions)
 *
 * Env vars:
 * - OPENWEATHER_API_KEY: OpenWeatherMap API key
 *
 * Query params (choose one):
 * - q=<city> (e.g. "London" or "London,UK")
 * - lat=<latitude>&lon=<longitude>
 * - zip=<zip> (e.g. "94040,us")
 *
 * Optional:
 * - units=metric|imperial (default: metric)
 * - lang=<language code> (default: en)
 *
 * Returns: JSON with a simplified weather payload.
 */
'use strict';

const DEFAULT_UNITS = 'metric';
const DEFAULT_LANG = 'en';

// Simple in-memory cache (survives warm invocations)
const CACHE_TTL_MS = 60_000; // 1 minute
const cache = new Map();

function jsonResponse(statusCode, bodyObj) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // CORS (adjust to your domain in production)
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,OPTIONS',
      'access-control-allow-headers': 'content-type',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(bodyObj),
  };
}

function getQuery(event) {
  return event?.queryStringParameters ?? {};
}

function normalizeUnits(units) {
  const u = String(units || '').toLowerCase();
  if (u === 'metric' || u === 'imperial') return u;
  return DEFAULT_UNITS;
}

function cacheKeyFromUrl(url) {
  return url;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!res.ok) {
    // Attempt to include upstream error details (if JSON)
    let upstream = null;
    try {
      upstream = await res.json();
    } catch {
      // ignore
    }
    const err = new Error(`Upstream weather API error: ${res.status} ${res.statusText}`);
    err.statusCode = res.status;
    err.upstream = upstream;
    throw err;
  }

  return res.json();
}

function simplifyOpenWeather(data) {
  const weather0 = Array.isArray(data?.weather) ? data.weather[0] : null;
  return {
    provider: 'openweathermap',
    location: {
      name: data?.name ?? null,
      country: data?.sys?.country ?? null,
      coord: data?.coord ?? null,
      timezone: data?.timezone ?? null,
    },
    conditions: {
      main: weather0?.main ?? null,
      description: weather0?.description ?? null,
      icon: weather0?.icon ?? null,
    },
    temperature: {
      current: data?.main?.temp ?? null,
      feelsLike: data?.main?.feels_like ?? null,
      min: data?.main?.temp_min ?? null,
      max: data?.main?.temp_max ?? null,
      humidity: data?.main?.humidity ?? null,
      pressure: data?.main?.pressure ?? null,
    },
    wind: {
      speed: data?.wind?.speed ?? null,
      deg: data?.wind?.deg ?? null,
      gust: data?.wind?.gust ?? null,
    },
    clouds: data?.clouds?.all ?? null,
    visibility: data?.visibility ?? null,
    dt: data?.dt ?? null,
    units: data?.units ?? null,
  };
}

exports.handler = async (event) => {
  // Handle preflight
  if (event?.requestContext?.http?.method === 'OPTIONS' || event?.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,OPTIONS',
        'access-control-allow-headers': 'content-type',
      },
      body: '',
    };
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, {
      error: 'Server misconfigured: missing OPENWEATHER_API_KEY',
    });
  }

  const q = getQuery(event);
  const units = normalizeUnits(q.units);
  const lang = q.lang ? String(q.lang) : DEFAULT_LANG;

  const base = new URL('https://api.openweathermap.org/data/2.5/weather');
  base.searchParams.set('appid', apiKey);
  base.searchParams.set('units', units);
  base.searchParams.set('lang', lang);

  if (q.q) {
    base.searchParams.set('q', String(q.q));
  } else if (q.zip) {
    base.searchParams.set('zip', String(q.zip));
  } else if (q.lat && q.lon) {
    base.searchParams.set('lat', String(q.lat));
    base.searchParams.set('lon', String(q.lon));
  } else {
    return jsonResponse(400, {
      error: 'Missing location query. Provide `q`, `zip`, or `lat`+`lon`.',
      examples: [
        { q: 'London' },
        { zip: '94040,us' },
        { lat: '37.3861', lon: '-122.0839' },
      ],
    });
  }

  const url = base.toString();
  const key = cacheKeyFromUrl(url);
  const now = Date.now();

  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return jsonResponse(200, { ...cached.value, cached: true });
  }

  try {
    const data = await fetchJson(url);
    // Attach units to make client display easier
    data.units = units;

    const simplified = simplifyOpenWeather(data);
    cache.set(key, { value: simplified, expiresAt: now + CACHE_TTL_MS });

    return jsonResponse(200, { ...simplified, cached: false });
  } catch (err) {
    const status = err?.statusCode && Number.isFinite(err.statusCode) ? err.statusCode : 502;
    return jsonResponse(status, {
      error: err?.message || 'Unknown error',
      upstream: err?.upstream ?? null,
    });
  }
};

