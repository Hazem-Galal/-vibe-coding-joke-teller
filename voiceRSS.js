// VoiceRSS Javascript SDK - Modernized with Fetch API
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
      const audio = new Audio();
      const codecMap = {
        mp3: 'audio/mpeg',
        wav: 'audio/wav',
        aac: 'audio/aac',
        ogg: 'audio/ogg',
        caf: 'audio/x-caf'
      };
      
      const mimeType = codecMap[settings.c.toLowerCase()];
      if (mimeType) {
        const canPlay = audio.canPlayType(mimeType).replace('no', '');
        if (!canPlay) {
          throw new Error(`The browser does not support the audio codec ${settings.c}`);
        }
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
      
      const text = await response.text();
      
      if (text.indexOf('ERROR') === 0) {
        throw new Error(text);
      }
      
      audioElement.src = text;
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
    const codecs = [
      { type: 'audio/mpeg', name: 'mp3' },
      { type: 'audio/wav', name: 'wav' },
      { type: 'audio/aac', name: 'aac' },
      { type: 'audio/ogg', name: 'ogg' },
      { type: 'audio/x-caf', name: 'caf' }
    ];
    
    for (const codec of codecs) {
      if (audio.canPlayType(codec.type).replace('no', '')) {
        return codec.name;
      }
    }
    
    return '';
  }
};