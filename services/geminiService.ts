
import { GoogleGenAI } from "@google/genai";

export class GeminiFashionService {
  /**
   * LANGKAH 1: Menganalisis gambar model dan baju untuk membuat prompt deskriptif.
   */
  async analyzeStyle(
    modelBase64: string, 
    modelMime: string,
    outfitBase64: string,
    outfitMime: string,
    height: string,
    weight: string
  ): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: {
          parts: [
            { inlineData: { data: modelBase64, mimeType: modelMime } },
            { inlineData: { data: outfitBase64, mimeType: outfitMime } },
            { text: `Bertindaklah sebagai ahli fashion kelas dunia. Deskripsikan secara sangat detail visual gabungan jika orang di gambar 1 (Tinggi: ${height}cm, Berat: ${weight}kg) mengenakan pakaian di gambar 2. Deskripsikan bagaimana baju tersebut jatuh di tubuh dengan proporsi tersebut, pose, wajah, dan detail tekstur kain dalam Bahasa Inggris untuk prompt image generator. Mulai output langsung dengan 'A photorealistic full-body shot of...'` }
          ]
        }
      });

      const prompt = response.text;
      if (!prompt) throw new Error("Gagal menganalisis gaya. AI tidak memberikan respon.");
      return prompt;
    } catch (err: any) {
      throw new Error(`Analisis Gagal: ${err.message || "Pastikan gambar yang diunggah jelas."}`);
    }
  }

  /**
   * LANGKAH 2: Menghasilkan gambar akhir menggunakan prompt dari Langkah 1.
   */
  async generateVisual(
    prompt: string,
    modelBase64: string,
    modelMime: string,
    outfitBase64: string,
    outfitMime: string
  ): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image', 
        contents: {
          parts: [
            { inlineData: { data: modelBase64, mimeType: modelMime } },
            { inlineData: { data: outfitBase64, mimeType: outfitMime } },
            { text: `${prompt}. Ensure the facial identity of the person from the first image is perfectly preserved. The outfit from the second image must be rendered exactly in terms of design and color.` }
          ]
        },
        config: {
          imageConfig: { aspectRatio: "9:16" }
        }
      });

      let imageUrl: string | null = null;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (!imageUrl) throw new Error("Gagal merender gambar. Coba lagi.");
      return imageUrl;
    } catch (err: any) {
      throw new Error(`Generasi Gagal: ${err.message || "Gagal menggabungkan gambar."}`);
    }
  }
}
