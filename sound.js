const SoundEngine = {
    audioCtx: null,
    buffers: {},
    bgMusicNode: null,
    musicGainNode: null, 
    isInitialized: false,
    
    musicVolume: 0.5,
    effectsVolume: 0.7,

    soundFiles: {
        ambient: 'sounds/bg.mp3',
        launch: 'sounds/launch.mp3',
        eat: 'sounds/explosion.mp3',
        binary: 'sounds/binary.mp3',
        setObj: 'sounds/set-object.mp3',
        devour: 'sounds/devouring.mp3' // Зарегистрировали новый файл
    },

    async init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContext();

        for (const [key, url] of Object.entries(this.soundFiles)) {
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error(`Статус ${response.status}`);
                const arrayBuffer = await response.arrayBuffer();
                this.buffers[key] = await this.audioCtx.decodeAudioData(arrayBuffer);
            } catch (err) {
                console.warn(`Не удалось загрузить звук: ${url}. Проверьте папку sounds/. Ошибка:`, err);
            }
        }

        this.playBackgroundMusic();
    },

    playBackgroundMusic() {
        if (!this.audioCtx || !this.buffers['ambient']) return;

        this.bgMusicNode = this.audioCtx.createBufferSource();
        this.bgMusicNode.buffer = this.buffers['ambient'];
        this.bgMusicNode.loop = true; 

        this.musicGainNode = this.audioCtx.createGain();
        this.musicGainNode.gain.setValueAtTime(this.musicVolume * 0.5, this.audioCtx.currentTime);

        this.bgMusicNode.connect(this.musicGainNode);
        this.musicGainNode.connect(this.audioCtx.destination);
        this.bgMusicNode.start(0);
    },

    setMusicVolume(val) {
        this.musicVolume = parseFloat(val) / 100;
        if (this.audioCtx && this.musicGainNode) {
            this.musicGainNode.gain.linearRampToValueAtTime(this.musicVolume * 0.5, this.audioCtx.currentTime + 0.1);
        }
    },

    setEffectsVolume(val) {
        this.effectsVolume = parseFloat(val) / 100;
    },

    playEffect(key, baseVolume = 0.5) {
        if (!this.audioCtx || !this.buffers[key]) return;

        const source = this.audioCtx.createBufferSource();
        source.buffer = this.buffers[key];

        const finalVolume = baseVolume * this.effectsVolume;

        const gainNode = this.audioCtx.createGain();
        gainNode.gain.setValueAtTime(finalVolume, this.audioCtx.currentTime);

        source.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
        source.start(0);
    },

    playLaunch() {
        this.playEffect('launch', 0.5); 
    },

    playSetObject() {
        this.playEffect('setObj', 0.4); 
    },

    playExplosion() {
        this.playEffect('eat', 0.1); 
    },

    playBinaryBlackHole() {
        this.playEffect('binary', 0.8); 
    },

    playDevouring() {
        this.playEffect('devour', 0.7); // Функция воспроизведения sounds/devouring.mp3
    }
};

window.addEventListener('click', () => {
    SoundEngine.init().then(() => {
        if (SoundEngine.audioCtx && SoundEngine.audioCtx.state === 'suspended') {
            SoundEngine.audioCtx.resume();
        }
    });
}, { once: true });
