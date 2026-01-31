# Joke Teller + Weather Lambda

This repo currently contains a small front-end "Joke Teller" demo (VoiceRSS + JokeAPI) and an AWS Lambda function you can deploy to fetch **current weather** (server-side) so you don't expose your weather API key in the browser.

## Front-end

Open `index.html` locally (or host it). Click the button to fetch a programming joke and have it spoken via VoiceRSS.

## Weather Lambda (AWS)

Code is in `lambda/weather/index.js`.

### Configure

Set an environment variable on the Lambda:

- `OPENWEATHER_API_KEY`: your OpenWeatherMap API key

### Request (examples)

If you deploy behind API Gateway, you can call it like:

- `GET /weather?q=London`
- `GET /weather?zip=94040,us&units=imperial`
- `GET /weather?lat=37.3861&lon=-122.0839`

The response is JSON and includes CORS headers (`access-control-allow-origin: *`) by default.

