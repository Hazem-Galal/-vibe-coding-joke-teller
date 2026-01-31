// VoiceRSS Javascript SDK - Optimized and Modernized
const VoiceRSS = {
  /**
   * Main speech function
   * @param {Object} settings - Speech configuration settings
   */
  speech(settings) {
    this._validate(settings);
    this._request(settings);
  },

  /**
   * Validate settings
   * @param {Object} settings - Settings to validate
   */
  _validate(settings) {
    if (!settings) {
      throw new Error('The settings are undefined');
    }
    if (!settings.key) {
      throw new Error('The API key is undefined');
    }
    if (!settings.src) {
      throw new Error('The text is undefined');
    }
    if (!settings.hl) {
      throw new Error('The language is undefined');
    }
    
    // Validate audio codec if specified
    if (settings.c && settings.c.toLowerCase() !== 'auto') {
      const audio = new Audio();
      let supported = false;
      
      switch (settings.c.toLowerCase()) {
        case 'mp3':
          supported = audio.canPlayType('audio/mpeg').replace('no', '');
          break;
        case 'wav':
          supported = audio.canPlayType('audio/wav').replace('no', '');
          break;
        case 'aac':
          supported = audio.canPlayType('audio/aac').replace('no', '');
          break;
        case 'ogg':
          supported = audio.canPlayType('audio/ogg').replace('no', '');
          break;
        case 'caf':
          supported = audio.canPlayType('audio/x-caf').replace('no', '');
          break;
      }
      
      if (!supported) {
        throw new Error(`The browser does not support the audio codec ${settings.c}`);
      }
    }
  },

  /**
   * Make API request using modern fetch
   * @param {Object} settings - Request settings
   */
  async _request(settings) {
    const requestBody = this._buildRequest(settings);
    
    try {
      const response = await fetch('https://api.voicerss.org/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
        },
        body: requestBody
      });
      
      const responseText = await response.text();
      
      // Check for API errors
      if (responseText.startsWith('ERROR')) {
        throw new Error(responseText);
      }
      
      // Get audio element from DOM
      const audioElement = document.getElementById('audio');
      if (!audioElement) {
        throw new Error('Audio element not found');
      }
      
      // Set audio source and play when loaded
      audioElement.src = responseText;
      audioElement.onloadedmetadata = () => {
        audioElement.play().catch(error => {
          console.error('Error playing audio:', error);
        });
      };
      
    } catch (error) {
      console.error('VoiceRSS API Error:', error);
      throw error;
    }
  },

  /**
   * Build request body
   * @param {Object} settings - Settings to build request from
   * @returns {string} URL-encoded request body
   */
  _buildRequest(settings) {
    const codec = settings.c && settings.c.toLowerCase() !== 'auto' 
      ? settings.c 
      : this._detectCodec();
    
    return `key=${settings.key || ''}&src=${settings.src || ''}&hl=${settings.hl || ''}&r=${settings.r || ''}&c=${codec || ''}&f=${settings.f || ''}&ssml=${settings.ssml || ''}&b64=true`;
  },

  /**
   * Detect best supported audio codec
   * @returns {string} Supported codec name
   */
  _detectCodec() {
    const audio = new Audio();
    
    if (audio.canPlayType('audio/mpeg').replace('no', '')) return 'mp3';
    if (audio.canPlayType('audio/wav').replace('no', '')) return 'wav';
    if (audio.canPlayType('audio/aac').replace('no', '')) return 'aac';
    if (audio.canPlayType('audio/ogg').replace('no', '')) return 'ogg';
    if (audio.canPlayType('audio/x-caf').replace('no', '')) return 'caf';
    
    return '';
  }
};