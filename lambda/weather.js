/**
 * AWS Lambda: Weather API (no API key required)
 *
 * Supports:
 * - GET /weather?lat=..&lon=..[&units=metric|imperial]
 * - GET /weather?city=Seattle[&country=US][&units=metric|imperial]
 *
 * Data source:
 * - Geocoding: https://geocoding-api.open-meteo.com/v1/search
 * - Forecast:  https://api.open-meteo.com/v1/forecast
 *
 * Works with API Gateway REST (v1) and HTTP API (v2) proxy integrations.
 */

const DEFAULT_CORS_ORIGIN = '*';

function json(statusCode, body, extraHeaders = {}) {
  const isNoContent = statusCode === 204;
  return {
    statusCode,
    headers: {
      ...(isNoContent ? {} : { 'content-type': 'application/json; charset=utf-8' }),
      'cache-control': 'no-store',
      'access-control-allow-origin': process.env.CORS_ORIGIN || DEFAULT_CORS_ORIGIN,
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'GET,OPTIONS',
      ...extraHeaders,
    },
    body: isNoContent ? '' : JSON.stringify(body),
  };
}

function getQuery(event) {
  // HTTP API (v2): event.queryStringParameters
  // REST API (v1): event.queryStringParameters
  return event?.queryStringParameters || {};
}

function normalizeUnits(unitsRaw) {
  const units = String(unitsRaw || '').toLowerCase();
  if (units === 'imperial') {
    return {
      units: 'imperial',
      temperature_unit: 'fahrenheit',
      windspeed_unit: 'mph',
      precipitation_unit: 'inch',
    };
  }
  // default metric
  return {
    units: 'metric',
    temperature_unit: 'celsius',
    windspeed_unit: 'kmh',
    precipitation_unit: 'mm',
  };
}

function parseNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'accept': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Upstream error ${res.status} ${res.statusText}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function geocodeCity({ city, country }) {
  const params = new URLSearchParams({
    name: city,
    count: '1',
    language: 'en',
    format: 'json',
  });
  if (country) params.set('country', country);

  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
  const data = await fetchJson(url);
  const first = data?.results?.[0];
  if (!first) return null;
  return {
    lat: first.latitude,
    lon: first.longitude,
    name: first.name,
    admin1: first.admin1,
    country: first.country,
    timezone: first.timezone,
  };
}

async function getForecast({ lat, lon, units }) {
  const unitConfig = normalizeUnits(units);
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,precipitation,weather_code,wind_speed_10m',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code',
    timezone: 'auto',
    temperature_unit: unitConfig.temperature_unit,
    wind_speed_unit: unitConfig.windspeed_unit,
    precipitation_unit: unitConfig.precipitation_unit,
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const data = await fetchJson(url);
  return { data, unitConfig };
}

function pickCurrent(data) {
  // Open-Meteo "current" shape:
  // current: { time, interval, temperature_2m, ... }
  // current_units: { temperature_2m: "°C", ... }
  const current = data?.current || null;
  const units = data?.current_units || {};
  if (!current) return null;
  return {
    time: current.time,
    temperature: current.temperature_2m,
    temperature_unit: units.temperature_2m,
    apparent_temperature: current.apparent_temperature,
    apparent_temperature_unit: units.apparent_temperature,
    humidity: current.relative_humidity_2m,
    humidity_unit: units.relative_humidity_2m,
    precipitation: current.precipitation,
    precipitation_unit: units.precipitation,
    weather_code: current.weather_code,
    wind_speed: current.wind_speed_10m,
    wind_speed_unit: units.wind_speed_10m,
    wind_direction: current.wind_direction_10m,
    wind_direction_unit: units.wind_direction_10m,
  };
}

export const handler = async (event) => {
  try {
    const method = event?.requestContext?.http?.method || event?.httpMethod || 'GET';
    if (method === 'OPTIONS') {
      return json(204, null, { 'cache-control': 'max-age=86400' });
    }
    if (method !== 'GET') {
      return json(405, { error: 'method_not_allowed', message: 'Use GET.' });
    }

    const q = getQuery(event);
    const units = q.units;

    let lat = parseNumber(q.lat);
    let lon = parseNumber(q.lon);
    let location = null;

    const city = q.city ? String(q.city).trim() : '';
    const country = q.country ? String(q.country).trim() : '';

    if ((lat === null || lon === null) && city) {
      location = await geocodeCity({ city, country: country || undefined });
      if (!location) {
        return json(404, {
          error: 'location_not_found',
          message: 'No matching location found for provided city.',
        });
      }
      lat = location.lat;
      lon = location.lon;
    }

    if (lat === null || lon === null) {
      return json(400, {
        error: 'missing_parameters',
        message: 'Provide `lat` and `lon`, or provide `city` (optional `country`).',
      });
    }

    const { data, unitConfig } = await getForecast({ lat, lon, units });
    const current = pickCurrent(data);

    return json(200, {
      ok: true,
      source: 'open-meteo',
      units: unitConfig.units,
      location: {
        name: location?.name || null,
        admin1: location?.admin1 || null,
        country: location?.country || null,
        latitude: lat,
        longitude: lon,
        timezone: data?.timezone || location?.timezone || null,
      },
      current,
      // Keep the rest available for clients that want more detail
      hourly: data?.hourly || null,
      hourly_units: data?.hourly_units || null,
      daily: data?.daily || null,
      daily_units: data?.daily_units || null,
      generated_at: new Date().toISOString(),
    }, {
      // Allow light caching at the edge/client if desired
      'cache-control': 'public, max-age=60',
    });
  } catch (err) {
    console.error('Weather lambda failed:', err);
    return json(502, {
      error: 'bad_gateway',
      message: 'Weather provider request failed.',
    });
  }
};

