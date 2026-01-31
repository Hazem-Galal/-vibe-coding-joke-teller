// VoiceRSS Javascript SDK - Modernized
const VoiceRSS = {
  /**
   * Main speech synthesis function
   * @param {Object} settings - Configuration object
   * @param {HTMLAudioElement} audioElement - Audio element to play the speech
   */
  speech(settings, audioElement) {
    this._validate(settings);
    this._request(settings, audioElement);
  },

  /**
   * Validate required settings
   */
  _validate(settings) {
    if (!settings) throw new Error('Settings are undefined');
    if (!settings.key) throw new Error('API key is undefined');
    if (!settings.src) throw new Error('Text is undefined');
    if (!settings.hl) throw new Error('Language is undefined');

    // Validate codec support if explicitly specified
    if (settings.c && settings.c.toLowerCase() !== 'auto') {
      const codecSupported = this._checkCodecSupport(settings.c.toLowerCase());
      if (!codecSupported) {
        throw new Error(`Browser does not support audio codec: ${settings.c}`);
      }
    }
  },

  /**
   * Check if browser supports the specified codec
   */
  _checkCodecSupport(codec) {
    const audio = new Audio();
    const mimeTypes = {
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      aac: 'audio/aac',
      ogg: 'audio/ogg',
      caf: 'audio/x-caf'
    };
    const mimeType = mimeTypes[codec];
    return mimeType ? audio.canPlayType(mimeType).replace('no', '') : false;
  },

  /**
   * Make the API request using modern fetch API
   */
  async _request(settings, audioElement) {
    const requestBody = this._buildRequest(settings);

    try {
      const response = await fetch('https://api.voicerss.org/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
        },
        body: requestBody
      });

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const audioData = await response.text();

      // Check for API error responses
      if (audioData.startsWith('ERROR')) {
        throw new Error(audioData);
      }

      // Set audio source and play when ready
      audioElement.src = audioData;
      audioElement.onloadedmetadata = () => audioElement.play();
    } catch (error) {
      console.error('VoiceRSS Error:', error.message);
      throw error;
    }
  },

  /**
   * Build the request body string
   */
  _buildRequest(settings) {
    const codec = settings.c && settings.c.toLowerCase() !== 'auto' 
      ? settings.c 
      : this._detectCodec();

    const params = new URLSearchParams({
      key: settings.key || '',
      src: settings.src || '',
      hl: settings.hl || '',
      r: settings.r || '',
      c: codec || '',
      f: settings.f || '',
      ssml: settings.ssml || '',
      b64: 'true'
    });

    return params.toString();
  },

  /**
   * Detect the best supported audio codec
   */
  _detectCodec() {
    const audio = new Audio();
    const codecs = [
      { name: 'mp3', mime: 'audio/mpeg' },
      { name: 'wav', mime: 'audio/wav' },
      { name: 'aac', mime: 'audio/aac' },
      { name: 'ogg', mime: 'audio/ogg' },
      { name: 'caf', mime: 'audio/x-caf' }
    ];

    for (const { name, mime } of codecs) {
      if (audio.canPlayType(mime).replace('no', '')) {
        return name;
      }
    }
    return '';
  }
};