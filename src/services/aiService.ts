import { apiGet } from "./apiClient";

export interface AIRecommendation {
    title: string;
    category: string;
    reason: string;
    suggestion: string;
    potentialSaving: number;
    priority: "high" | "medium" | "low";
}

export interface RecommendationSource {
    category: string;
    source: string;
    score: number;
}

export interface RecommendationsResponse {
    period: {
        month: number;
        year: number;
    };
    summary: string;
    recommendations: AIRecommendation[];
    sources: RecommendationSource[];
}

export const fetchAIRecommendations = async (
    month?: number,
    year?: number
): Promise<RecommendationsResponse> => {
    let endpoint = "/ai/recommendations";

    if (month !== undefined && year !== undefined) {
        endpoint += `?month=${month}&year=${year}`;
    }

    return apiGet<RecommendationsResponse>(endpoint);
};