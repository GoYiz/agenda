import { GoogleGenAI, Type } from "@google/genai";
import { SubTask } from "../types";

// Helper to generate a unique ID
const generateId = () => Math.random().toString(36).substring(2, 9);

export const generateSubtasks = async (taskTitle: string): Promise<SubTask[]> => {
  try {
    // Check if API key is available securely, guarding against undefined process or process.env in browser
    const apiKey = typeof process !== 'undefined' && process.env ? process.env.API_KEY : undefined;
    
    if (!apiKey) {
      throw new Error("API Key not found");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Break down the following task into 3 to 5 concrete, actionable subtasks. 
      Task: "${taskTitle}"
      Return only the list of subtask titles.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "The title of the subtask" }
            },
            required: ["title"]
          }
        }
      }
    });

    const rawJson = response.text;
    if (!rawJson) return [];

    const parsedData = JSON.parse(rawJson) as { title: string }[];
    
    return parsedData.map(item => ({
      id: generateId(),
      title: item.title,
      completed: false
    }));

  } catch (error) {
    console.error("Error generating subtasks:", error);
    throw error;
  }
};