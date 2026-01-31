// Cache DOM elements
const button = document.getElementById('button');
const audioElement = document.getElementById('audio');

// Button state management
const setButtonDisabled = (disabled) => {
  button.disabled = disabled;
};

// VoiceRSS Speech Function
function tellMe(joke) {
  // Use encodeURIComponent for proper URL encoding (handles all special characters)
  const encodedJoke = encodeURIComponent(joke.trim());
  
  VoiceRSS.speech({
    key: 'e985f868e96c46d9b0789c3855350152',
    src: encodedJoke,
    hl: 'en-us',
    r: 0,
    c: 'mp3',
    f: '44khz_16bit_stereo',
    ssml: false,
  }, audioElement);
}

// Get jokes from Joke API
async function getJokes() {
  // Updated to the current official JokeAPI endpoint
  const apiUrl = 'https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,religious,political,racist,sexist,explicit';
  
  // Disable button immediately to prevent double-clicks
  setButtonDisabled(true);
  
  try {
    const response = await fetch(apiUrl);
    
    // Check for HTTP errors
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Check for API errors
    if (data.error) {
      throw new Error(data.message || 'API returned an error');
    }
    
    // Build joke string based on joke type (single or two-part)
    const joke = data.type === 'twopart' 
      ? `${data.setup} ... ${data.delivery}` 
      : data.joke;
    
    tellMe(joke);
  } catch (error) {
    console.error('Failed to fetch joke:', error.message);
    // Re-enable button on error so user can retry
    setButtonDisabled(false);
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', () => setButtonDisabled(false));
