const button = document.getElementById('button');
const audioElement = document.getElementById('audio');
const API_URL =
  'https://sv443.net/jokeapi/v2/joke/Programming?blacklistFlags=nsfw,racist,sexist';

// Disable/Enable Button
function setButtonDisabled(isDisabled) {
  button.disabled = isDisabled;
}

// VoiceRSS Speech Function
function tellMe(joke) {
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
  let joke = '';
  setButtonDisabled(true);
  try {
    const response = await fetch(API_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Joke API error: ${response.status}`);
    }
    const data = await response.json();
    // Assign One or Two Part Joke
    if (data.setup) {
      joke = `${data.setup} ... ${data.delivery}`;
    } else {
      joke = data.joke;
    }
    // Passing Joke to VoiceRSS API
    tellMe(joke);
  } catch (error) {
    console.error('Failed to fetch joke', error);
    setButtonDisabled(false);
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
audioElement.addEventListener('ended', () => setButtonDisabled(false));
audioElement.addEventListener('error', () => setButtonDisabled(false));
