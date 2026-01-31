const button = document.getElementById('button');
const audioElement = document.getElementById('audio');

// Disable/Enable Button
function toggleButton() {
  button.disabled = !button.disabled;
}

// Update button text for better UX
function setButtonText(text) {
  button.textContent = text;
}

// VoiceRSS Speech Function
function tellMe(joke) {
  // Use proper URL encoding instead of manual replace
  const jokeString = encodeURIComponent(joke.trim());
  // VoiceRSS Speech Parameters
  VoiceRSS.speech({
    // Normally, don't write out API Keys like this, but an exception made here because it's free.
    key: 'e985f868e96c46d9b0789c3855350152',
    src: jokeString,
    hl: 'en-us',
    r: 0,
    c: 'mp3',
    f: '44khz_16bit_stereo',
    ssml: false,
  });
}

// Get jokes from Joke API
async function getJokes() {
  // Updated to current API endpoint
  const apiUrl = 'https://v2.jokeapi.dev/joke/Programming?blacklistFlags=nsfw,religious,political,racist,sexist,explicit';
  
  try {
    toggleButton();
    setButtonText('Loading...');
    
    const response = await fetch(apiUrl);
    
    // Check if response is ok
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Check for API error
    if (data.error) {
      throw new Error('No jokes available');
    }
    
    // Assign One or Two Part Joke
    let joke = '';
    if (data.setup) {
      joke = `${data.setup} ... ${data.delivery}`;
    } else {
      joke = data.joke;
    }
    
    // Passing Joke to VoiceRSS API
    tellMe(joke);
    setButtonText('Playing...');
    
  } catch (error) {
    // Proper error handling with user feedback
    console.error('Error fetching joke:', error);
    setButtonText('Error! Try Again');
    toggleButton();
    
    // Reset button text after 2 seconds
    setTimeout(() => {
      setButtonText('Tell Me A Joke');
    }, 2000);
  }
}

// Reset button when audio finishes
function onAudioEnded() {
  toggleButton();
  setButtonText('Tell Me A Joke');
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', onAudioEnded);
