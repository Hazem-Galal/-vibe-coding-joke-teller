const button = document.getElementById('button');
const audioElement = document.getElementById('audio');

// API Configuration
const JOKE_API_URL = 'https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,racist,sexist';
const VOICE_API_KEY = 'e985f868e96c46d9b0789c3855350152';

// Disable/Enable Button
function setButtonState(disabled) {
  button.disabled = disabled;
}

// VoiceRSS Speech Function
function tellMe(joke) {
  // Use encodeURIComponent for proper URL encoding of all special characters
  const encodedJoke = encodeURIComponent(joke.trim());
  
  VoiceRSS.speech({
    key: VOICE_API_KEY,
    src: encodedJoke,
    hl: 'en-us',
    r: 0,
    c: 'mp3',
    f: '44khz_16bit_stereo',
    ssml: false,
  });
}

// Extract joke text from API response
function parseJokeResponse(data) {
  if (data.error) {
    throw new Error(data.message || 'Failed to fetch joke');
  }
  // Handle two-part jokes (setup + delivery) and single jokes
  return data.setup ? `${data.setup} ... ${data.delivery}` : data.joke;
}

// Get jokes from Joke API
async function getJokes() {
  // Prevent double-clicks
  if (button.disabled) return;
  
  setButtonState(true);
  
  try {
    const response = await fetch(JOKE_API_URL);
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data = await response.json();
    const joke = parseJokeResponse(data);
    
    tellMe(joke);
  } catch (error) {
    console.error('Error fetching joke:', error);
    setButtonState(false);
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', () => setButtonState(false));
