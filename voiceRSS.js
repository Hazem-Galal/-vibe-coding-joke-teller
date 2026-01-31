// VoiceRSS Javascript SDK - Modernized
const VoiceRSS = {
  API_URL: 'https://api.voicerss.org/',

  // Codec to MIME type mapping
  CODEC_MIME_MAP: {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    caf: 'audio/x-caf',
  },

  speech(settings) {
    this._validate(settings);
    this._request(settings);
  },

  _validate(settings) {
    if (!settings) throw new Error('The settings are undefined');
    if (!settings.key) throw new Error('The API key is undefined');
    if (!settings.src) throw new Error('The text is undefined');
    if (!settings.hl) throw new Error('The language is undefined');

    // Validate codec support if explicitly specified
    const codec = settings.c?.toLowerCase();
    if (codec && codec !== 'auto') {
      const mimeType = this.CODEC_MIME_MAP[codec];
      if (mimeType && !this._canPlayType(mimeType)) {
        throw new Error(`The browser does not support the audio codec ${settings.c}`);
      }
    }
  },

  _canPlayType(mimeType) {
    return new Audio().canPlayType(mimeType).replace('no', '') !== '';
  },

  async _request(settings) {
    const body = this._buildRequest(settings);

    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body,
      });

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const audioData = await response.text();

      if (audioData.startsWith('ERROR')) {
        throw new Error(audioData);
      }

      audioElement.src = audioData;
      audioElement.onloadedmetadata = () => audioElement.play();
    } catch (error) {
      console.error('VoiceRSS error:', error);
      throw error;
    }
  },

  _buildRequest(settings) {
    const codec = settings.c?.toLowerCase() !== 'auto' ? settings.c : this._detectCodec();

    const params = new URLSearchParams({
      key: settings.key || '',
      src: settings.src || '',
      hl: settings.hl || '',
      r: settings.r || '',
      c: codec || '',
      f: settings.f || '',
      ssml: settings.ssml || '',
      b64: 'true',
    });

    return params.toString();
  },

  _detectCodec() {
    // Return first supported codec in order of preference
    const codecs = ['mp3', 'wav', 'aac', 'ogg', 'caf'];
    for (const codec of codecs) {
      if (this._canPlayType(this.CODEC_MIME_MAP[codec])) {
        return codec;
      }
    }
    return '';
  },
};