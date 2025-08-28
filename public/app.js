// 🎤 Web Speech API - Reconocimiento de voz en tiempo real
class VoiceToJSON {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.finalTranscript = '';

        this.initElements();
        this.initSpeechRecognition();
        this.bindEvents();
    }

    initElements() {
        this.micButton = document.getElementById('micButton');
        this.status = document.getElementById('status');
        this.textResult = document.getElementById('textResult');
        this.jsonResult = document.getElementById('jsonResult');
        this.loading = document.getElementById('loading');
        this.error = document.getElementById('error');
        this.clearButton = document.getElementById('clearButton');
    }

    initSpeechRecognition() {
        // Verificar soporte del navegador
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            this.showError('❌ Tu navegador no soporta reconocimiento de voz. Usa Chrome, Edge o Safari.');
            return;
        }

        // Crear instancia de reconocimiento
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();

        // Configuración
        this.recognition.continuous = true;          // Escucha continua
        this.recognition.interimResults = true;      // Resultados en tiempo real
        this.recognition.lang = 'es-ES';            // Idioma español
        this.recognition.maxAlternatives = 1;

        // Event listeners
        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateUI();
            this.status.textContent = '🎙️ Escuchando... habla ahora';
            this.hideError();
        };

        this.recognition.onresult = (event) => {
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;

                if (event.results[i].isFinal) {
                    this.finalTranscript += transcript + ' ';
                } else {
                    interimTranscript += transcript;
                }
            }

            // Mostrar texto en tiempo real
            const fullText = this.finalTranscript + interimTranscript;
            this.textResult.textContent = fullText || 'Habla para ver el texto aquí...';

            // Si hay texto final, procesarlo
            if (this.finalTranscript.trim()) {
                this.processText(this.finalTranscript.trim());
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Error de reconocimiento:', event.error);
            this.showError(`❌ Error: ${this.getErrorMessage(event.error)}`);
            this.stopListening();
        };

        this.recognition.onend = () => {
            this.isListening = false;
            this.updateUI();

            if (this.finalTranscript.trim()) {
                this.status.textContent = '✅ Procesamiento completado';
            } else {
                this.status.textContent = 'Haz clic en el micrófono para empezar';
            }
        };
    }

    bindEvents() {
        this.micButton.addEventListener('click', () => {
            if (this.isListening) {
                this.stopListening();
            } else {
                this.startListening();
            }
        });

        this.clearButton.addEventListener('click', () => {
            this.clearResults();
        });
    }

    startListening() {
        if (!this.recognition) {
            this.showError('❌ Reconocimiento de voz no disponible');
            return;
        }

        this.finalTranscript = '';
        this.hideError();

        try {
            this.recognition.start();
        } catch (error) {
            this.showError('❌ Error al iniciar el reconocimiento');
            console.error(error);
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
        }
    }

    updateUI() {
        if (this.isListening) {
            this.micButton.classList.add('listening');
            this.micButton.textContent = '⏸️';
            this.status.classList.add('listening');
        } else {
            this.micButton.classList.remove('listening');
            this.micButton.textContent = '🎤';
            this.status.classList.remove('listening');
        }
    }

    async processText(text) {
        try {
            this.showLoading(true);
            this.jsonResult.textContent = 'Procesando con IA...';

            // Enviar al backend
            const response = await fetch('/api/text-to-json', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ texto: text })
            });

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const data = await response.json();

            // Mostrar resultado JSON formateado
            this.jsonResult.textContent = JSON.stringify(data.json_generado, null, 2);

            this.hideError();

        } catch (error) {
            console.error('Error al procesar:', error);
            this.showError(`❌ Error al procesar: ${error.message}`);
            this.jsonResult.textContent = 'Error al procesar el texto';
        } finally {
            this.showLoading(false);
        }
    }

    showLoading(show) {
        this.loading.style.display = show ? 'block' : 'none';
    }

    showError(message) {
        this.error.textContent = message;
        this.error.style.display = 'block';
    }

    hideError() {
        this.error.style.display = 'none';
    }

    clearResults() {
        this.finalTranscript = '';
        this.textResult.textContent = 'Aquí aparecerá el texto que digas...';
        this.jsonResult.textContent = 'Aquí aparecerá el JSON estructurado...';
        this.status.textContent = 'Haz clic en el micrófono para empezar';
        this.hideError();

        if (this.isListening) {
            this.stopListening();
        }
    }

    getErrorMessage(error) {
        const errorMessages = {
            'network': 'Sin conexión a internet',
            'not-allowed': 'Permiso de micrófono denegado',
            'no-speech': 'No se detectó voz',
            'audio-capture': 'No se puede acceder al micrófono',
            'service-not-allowed': 'Servicio no permitido'
        };

        return errorMessages[error] || `Error desconocido: ${error}`;
    }
}

// 🚀 Inicializar cuando carga la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎤 Iniciando aplicación de Voz a JSON...');
    new VoiceToJSON();

    // Verificar HTTPS (necesario para Web Speech API)
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
        console.warn('⚠️ Web Speech API funciona mejor con HTTPS');
    }
});
