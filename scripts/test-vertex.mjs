import { VertexAI } from '@google-cloud/vertexai'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.resolve(__dirname, '../.env.local')
dotenv.config({ path: envPath })

// Key dosyasının yolunu kontrol et ve çevre değişkenine ayarla
const defaultKeyPath = path.resolve(__dirname, '../gcp-key.json')
if (fs.existsSync(defaultKeyPath)) {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = defaultKeyPath
} else {
  const rootKeyPath = path.resolve(__dirname, '../../gcp-key.json')
  if (fs.existsSync(rootKeyPath)) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = rootKeyPath
  }
}

console.log('GCP Key Yolu:', process.env.GOOGLE_APPLICATION_CREDENTIALS)
console.log('Key dosyası mevcut mu:', fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS || ''))

const projectId = process.env.GCP_PROJECT_ID || 'decent-essence-474411-u3'
const location = process.env.GCP_LOCATION || 'us-central1'

console.log(`Vertex AI başlatılıyor: Proje=${projectId}, Bölge=${location}`)

const vertexAI = new VertexAI({
  project: projectId,
  location: location,
})

const model = vertexAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
})

export async function testGemini() {
  const prompt = 'Merhaba Gemini, bağlantı başarılı mı? Kısaca cevap ver.'
  console.log(`Prompt gönderiliyor: "${prompt}"`)
  const response = await model.generateContent(prompt)
  const candidate = response.response.candidates?.[0]
  const text = candidate?.content?.parts?.[0]?.text

  console.log('\n--- Gemini Yanıtı ---')
  console.log(text)
  console.log('--------------------')
  return text
}

testGemini()
  .then(() => {
    console.log('✅ Vertex AI testi başarıyla tamamlandı!')
    process.exit(0)
  })
  .catch((err) => {
    console.error('❌ Test hatası:', err)
    process.exit(1)
  })
