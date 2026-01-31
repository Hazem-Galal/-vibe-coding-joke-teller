// VoiceRSS Javascript SDK - Optimized
const VoiceRSS = {
  speech(settings) {
    this._validate(settings);
    this._request(settings);
  },

  _validate(settings) {
    if (!settings) throw new Error('The settings are undefined');
    if (!settings.key) throw new Error('The API key is undefined');
    if (!settings.src) throw new Error('The text is undefined');
    if (!settings.hl) throw new Error('The language is undefined');

    if (settings.c && settings.c.toLowerCase() !== 'auto') {
      let isSupported = false;
      const audio = new Audio();
      
      switch (settings.c.toLowerCase()) {
        case 'mp3':
          isSupported = audio.canPlayType('audio/mpeg').replace('no', '');
          break;
        case 'wav':
          isSupported = audio.canPlayType('audio/wav').replace('no', '');
          break;
        case 'aac':
          isSupported = audio.canPlayType('audio/aac').replace('no', '');
          break;
        case 'ogg':
          isSupported = audio.canPlayType('audio/ogg').replace('no', '');
          break;
        case 'caf':
          isSupported = audio.canPlayType('audio/x-caf').replace('no', '');
          break;
      }
      
      if (!isSupported) {
        throw new Error(`The browser does not support the audio codec ${settings.c}`);
      }
    }
  },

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

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseText = await response.text();
      
      if (responseText.indexOf('ERROR') === 0) {
        throw new Error(responseText);
      }

      const audioElement = document.getElementById('audio');
      audioElement.src = responseText;
      audioElement.onloadedmetadata = () => {
        audioElement.play();
      };
    } catch (error) {
      console.error('VoiceRSS API Error:', error);
      throw error;
    }
  },

  _buildRequest(settings) {
    const codec = settings.c && settings.c.toLowerCase() !== 'auto' 
      ? settings.c 
      : this._detectCodec();
    
    return `key=${settings.key || ''}&src=${settings.src || ''}&hl=${settings.hl || ''}&r=${settings.r || ''}&c=${codec || ''}&f=${settings.f || ''}&ssml=${settings.ssml || ''}&b64=true`;
  },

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