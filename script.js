'use strict';

const button = document.getElementById('button');
// VoiceRSS SDK expects a global `audioElement` variable to exist.
// It is referenced inside `voiceRSS.js` when audio is returned.
window.audioElement = document.getElementById('audio');

// Disable/Enable Button
function setButtonDisabled(disabled) {
  button.disabled = Boolean(disabled);
}

// VoiceRSS Speech Function
function tellMe(joke) {
  const jokeString = encodeURIComponent(String(joke).trim());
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
  // Prevent double-clicks before the fetch completes.
  setButtonDisabled(true);

  let joke = '';
  const apiUrl = 'https://sv443.net/jokeapi/v2/joke/Programming?blacklistFlags=nsfw,racist,sexist';
  try {
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`Joke API error: ${response.status} ${response.statusText}`);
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
    // Re-enable on failure so user can try again.
    // eslint-disable-next-line no-console
    console.error(error);
    setButtonDisabled(false);
  }
}

// Event Listeners
button.addEventListener('click', getJokes);
window.audioElement.addEventListener('ended', () => setButtonDisabled(false));
