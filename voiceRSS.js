// VoiceRSS Javascript SDK - Modernized
const VoiceRSS = {
  // API endpoint
  API_URL: 'https://api.voicerss.org/',
  
  // Supported audio codecs with their MIME types
  CODEC_MIME_TYPES: {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    caf: 'audio/x-caf'
  },

  /**
   * Main speech synthesis function
   * @param {Object} settings - Configuration object
   */
  speech(settings) {
    this._validate(settings);
    this._request(settings);
  },

  /**
   * Validate settings object
   * @param {Object} settings - Configuration to validate
   */
  _validate(settings) {
    if (!settings) throw new Error('The settings are undefined');
    if (!settings.key) throw new Error('The API key is undefined');
    if (!settings.src) throw new Error('The text is undefined');
    if (!settings.hl) throw new Error('The language is undefined');

    // Validate codec support if specified
    if (settings.c && settings.c.toLowerCase() !== 'auto') {
      const codec = settings.c.toLowerCase();
      const mimeType = this.CODEC_MIME_TYPES[codec];
      
      if (mimeType) {
        const audio = new Audio();
        const canPlay = audio.canPlayType(mimeType).replace('no', '');
        if (!canPlay) {
          throw new Error(`The browser does not support the audio codec ${settings.c}`);
        }
      }
    }
  },

  /**
   * Make request to VoiceRSS API using modern fetch
   * @param {Object} settings - Request settings
   */
  async _request(settings) {
    const requestBody = this._buildRequest(settings);
    
    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
        },
        body: requestBody
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const audioData = await response.text();
      
      // Check for API error responses
      if (audioData.startsWith('ERROR')) {
        throw new Error(audioData);
      }

      // Set audio source and play when metadata loads
      audioElement.src = audioData;
      audioElement.onloadedmetadata = () => audioElement.play();
    } catch (error) {
      console.error('VoiceRSS Error:', error);
      throw error;
    }
  },

  /**
   * Build URL-encoded request body
   * @param {Object} settings - Request settings
   * @returns {string} URL-encoded request body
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
   * Auto-detect best supported audio codec
   * @returns {string} Codec name or empty string
   */
  _detectCodec() {
    const audio = new Audio();
    
    // Check codecs in order of preference
    const codecs = ['mp3', 'wav', 'aac', 'ogg', 'caf'];
    
    for (const codec of codecs) {
      const mimeType = this.CODEC_MIME_TYPES[codec];
      if (audio.canPlayType(mimeType).replace('no', '')) {
        return codec;
      }
    }
    
    return '';
  }
};