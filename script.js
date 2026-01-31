// Cache DOM elements
const button = document.getElementById('button');
const audioElement = document.getElementById('audio');

// API configuration
const JOKE_API_URL = 'https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,religious,political,racist,sexist,explicit';
const VOICE_API_KEY = 'e985f868e96c46d9b0789c3855350152';

// Button state management
const disableButton = () => { button.disabled = true; };
const enableButton = () => { button.disabled = false; };

// VoiceRSS Speech Function
function tellMe(joke) {
  // Use encodeURIComponent for proper URL encoding of all special characters
  const jokeString = encodeURIComponent(joke.trim());
  
  VoiceRSS.speech({
    key: VOICE_API_KEY,
    src: jokeString,
    hl: 'en-us',
    r: 0,
    c: 'mp3',
    f: '44khz_16bit_stereo',
    ssml: false,
  });
}

// Extract joke text from API response
function extractJoke(data) {
  // Two-part jokes have setup and delivery, single jokes just have joke
  return data.setup 
    ? `${data.setup} ... ${data.delivery}` 
    : data.joke;
}

// Get jokes from Joke API
async function getJokes() {
  // Disable button immediately to prevent double-clicks
  disableButton();
  
  try {
    const response = await fetch(JOKE_API_URL);
    
    // Validate response status
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Check for API error responses
    if (data.error) {
      throw new Error(data.message || 'Failed to fetch joke');
    }
    
    const joke = extractJoke(data);
    tellMe(joke);
  } catch (error) {
    console.error('Error fetching joke:', error);
    // Re-enable button on error so user can try again
    enableButton();
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', enableButton);
