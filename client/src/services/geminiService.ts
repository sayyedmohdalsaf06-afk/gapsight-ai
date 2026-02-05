import { AnalysisResult } from "../types";
import { api } from "@shared/routes";

// Using the shared API definition to ensure path consistency
// but we need to construct the full URL relative to where the client processes it (proxy)
const DIAGNOSE_ENDPOINT = "/api/diagnose";

export const analyzeExplanation = async (
  concept: string,
  explanation: string,
  imageData?: string,
  sessionId?: string,
  userId?: string
): Promise<AnalysisResult> => {
  try {
    const formData = new FormData();
    formData.append("user_explanation", explanation);
    formData.append("concept_name", concept);

    if (sessionId) {
      formData.append("session_id", sessionId);
    }

    if (userId) {
      formData.append("user_id", userId);
    }

    if (imageData && imageData.startsWith("data:")) {
      // Convert base64 data URL to Blob for upload
      const fetchResponse = await fetch(imageData);
      const blob = await fetchResponse.blob();
      formData.append("file", blob, "upload.jpg");
    }

    const response = await fetch(DIAGNOSE_ENDPOINT, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Analysis failed");
    }

    const result = await response.json();

    // Map backend response to AnalysisResult type expected by frontend
    return {
      conceptName: result.inferred_concept || result.conceptName || concept,
      confidenceScore: result.confidence,
      knowledgeCoverage: result.knowledge_coverage,
      missingPrerequisites: result.missing_prerequisites || [],
      rootCauseAnalysis: result.root_cause || result.rootCause,
      repairQuestion: result.repair_question || result.repairQuestion,
      resources: result.learning_resources || result.learningResources || [], // Handle both snake_case (API) and camelCase (DB)
      analysisDate: new Date(result.timestamp || Date.now()).toLocaleDateString(),
      originalExplanation: explanation,
      // Pass through IDs for session management
      sessionId: result.session_id,
      diagnosisId: result.diagnosis_id
    } as AnalysisResult & { sessionId?: string, diagnosisId?: number };

  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
};
