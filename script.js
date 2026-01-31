const button = document.getElementById('button');
const audioElement = document.getElementById('audio');

// Disable/Enable Button
function toggleButton() {
  button.disabled = !button.disabled;
}

// Update button text for better UX
function updateButtonText(text) {
  button.textContent = text;
}

// VoiceRSS Speech Function
async function tellMe(joke) {
  // Use encodeURIComponent for proper URL encoding
  const jokeString = encodeURIComponent(joke.trim());
  
  try {
    // VoiceRSS Speech Parameters
    await VoiceRSS.speech({
      // Normally, don't write out API Keys like this, but an exception made here because it's free.
      key: 'e985f868e96c46d9b0789c3855350152',
      src: jokeString,
      hl: 'en-us',
      r: 0,
      c: 'mp3',
      f: '44khz_16bit_stereo',
      ssml: false,
    });
  } catch (error) {
    console.error('VoiceRSS Error:', error);
    updateButtonText('Tell Me A Joke');
    toggleButton();
    alert('Failed to generate speech. Please try again.');
  }
}

// Get jokes from Joke API
async function getJokes() {
  let joke = '';
  // Updated to current API URL
  const apiUrl = 'https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,religious,political,racist,sexist,explicit';
  
  try {
    updateButtonText('Loading...');
    toggleButton();
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Check for API errors
    if (data.error) {
      throw new Error(data.message || 'API returned an error');
    }
    
    // Assign One or Two Part Joke
    if (data.setup) {
      joke = `${data.setup} ... ${data.delivery}`;
    } else {
      joke = data.joke;
    }
    
    // Passing Joke to VoiceRSS API
    await tellMe(joke);
  } catch (error) {
    console.error('Failed to fetch joke:', error);
    updateButtonText('Tell Me A Joke');
    toggleButton();
    alert('Failed to load joke. Please try again.');
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', () => {
  updateButtonText('Tell Me A Joke');
  toggleButton();
});
