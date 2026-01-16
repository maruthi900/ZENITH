import { GoogleGenAI } from "@google/genai";
import { Task } from '../types';

// Initialize the client with the API key from the environment variable.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getDayAnalysis = async (tasks: Task[], date: string) => {
  // Check for API Key availability but do not ask user to input it in UI
  if (!process.env.API_KEY) {
    console.warn("API Key not found for Gemini Service");
    return "Please configure your API Key to get AI insights.";
  }

  // Filter tasks for the specific date
  const daysTasks = tasks.filter(t => t.date === date);

  if (daysTasks.length === 0) return "No tasks scheduled for this day. Enjoy your free time!";

  const taskList = daysTasks.map(t => `- ${t.title} (${t.priority}, ${t.duration})`).join('\n');
  const prompt = `
    Here is my daily task list for ${date}:
    ${taskList}

    Provide a short, motivating summary (max 3 sentences) on how to tackle this day effectively. Focus on the high priority items.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error fetching Gemini analysis:", error);
    return "Unable to generate insights at the moment.";
  }
};