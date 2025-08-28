import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import Groq from "groq-sdk";

// Cargar variables de entorno
dotenv.config();

// Configuración para ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Servir archivos estáticos

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function generarJSON(fraseUsuario) {
    const prompt = `
You are an assistant that converts natural language into structured JSON commands.  
The JSON must always follow this schema:

{
  "intencion": "string",
  "parametros": {
    "id_sucursal": number or null,
    "id_dentista": number or null,
    "id_paciente": number or null,
    "fecha": "YYYY-MM-DD" or null,
    "hora_inicio": "HH:MM" or null,
    "hora_fin": "HH:MM" or null,
    "duracion": number or null,
    "comentario": string or null
  }
}

Rules:
- Always output **only valid JSON**, nothing else.
- If some data is missing from the user request, set its value to null.
- intencion must be one of: ["agendar_cita", "cancelar_cita", "cambiar_cita"].
- Dates must be ISO format: YYYY-MM-DD.
- Times must be 24h format: HH:MM.
- Keep comentario short if provided by the user, otherwise use "Cita generada automáticamente".
`;

    const completion = await client.chat.completions.create({
        model: "llama3-8b-8192", // gratis
        messages: [
            { role: "system", content: prompt },
            { role: "user", content: fraseUsuario },
        ],
        temperature: 0,
    });

    const rawOutput = completion.choices[0].message.content;

    try {
        return JSON.parse(rawOutput);
    } catch (e) {
        console.error("⚠️ Error al parsear JSON:", e);
        return { error: "Error al parsear JSON", raw: rawOutput };
    }
}

// 🌐 Rutas del API
app.post('/api/text-to-json', async (req, res) => {
    try {
        const { texto } = req.body;

        if (!texto) {
            return res.status(400).json({ error: 'El campo texto es requerido' });
        }

        console.log('📝 Procesando:', texto);
        const resultado = await generarJSON(texto);

        res.json({
            texto_original: texto,
            json_generado: resultado,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Error en API:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Ruta principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 🚀 Iniciar servidor
app.listen(PORT, () => {
    console.log(`🎤 Servidor ejecutándose en http://localhost:${PORT}`);
    console.log(`📱 Abre tu navegador y ve a la URL para usar la interfaz de voz`);
});
