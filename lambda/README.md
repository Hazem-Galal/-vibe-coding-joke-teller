# Weather Lambda (Open-Meteo)

This folder contains an AWS Lambda handler that returns **current weather + hourly/daily data**.

## Request

- `GET ?lat=<number>&lon=<number>[&units=metric|imperial]`
- `GET ?city=<string>[&country=<2-letter code>][&units=metric|imperial]`

## Response

Returns JSON with:

- `location`: resolved location + coordinates
- `current`: current conditions
- `hourly`, `daily`: raw Open-Meteo blocks for clients that want more detail

## CORS

By default it responds with `Access-Control-Allow-Origin: *`.
You can override with `CORS_ORIGIN` environment variable.

## Notes

- Uses Open-Meteo, which does **not** require an API key.
- Uses Node's built-in `fetch` (Lambda Node.js 18+).

