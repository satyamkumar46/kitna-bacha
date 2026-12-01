
import { apiPost } from './apiClient';

export interface StatTile {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface BreakdownRow {
  label: string;
  amount: string;
  icon: string;
  iconColor: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  highlightText?: string;
  highlightColor?: 'primary' | 'danger';
  textAfterHighlight?: string;
  timestamp: string;
  statTiles?: StatTile[];
  breakdownRows?: BreakdownRow[];
  tips?: string[];
}

export interface BudgetContextData {
  firstName: string;
  monthlyAllowance: number;
  savingsTarget: number;
  currency: string;
  transactions: import('@/store/Slice/expenseSlice').ExpenseItem[];
}


export interface AIChatReply {
  message: ChatMessage;
  sessionId: string;
}


/**
 * Backend response types.
 * These represent the chat.service.js response structure.
 */
interface BackendChatMessage {
  _id?: string;
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: unknown[];
  grounded?: boolean;
  createdAt?: string;
}

interface BackendChatResponse {
  sessionId: string;
  message: BackendChatMessage;
}

interface BackendApiResponse<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
}

export function formatChatTime(date = new Date()): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Converts the backend message into the format
 * expected by the existing React Native chat UI.
 */
function mapBackendMessage(message: BackendChatMessage): ChatMessage {
  return {
    id: message._id || message.id || `ai-${Date.now()}`,
    role: message.role,
    text: message.content,
    timestamp: formatChatTime(
      message.createdAt ? new Date(message.createdAt) : new Date()
    ),
  };
}

/**
 * Sends the user's message to the backend.
 *
 * Firebase ID token is automatically attached by apiClient.
 */

export async function generateAIChatReply(
  query: string,
  _ctx: BudgetContextData,
  sessionId?: string | null
): Promise<AIChatReply> {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    throw new Error('Please enter a message.');
  }

  const response = await apiPost<
    BackendChatResponse,
    { message: string; sessionId?: string | null }
  >('/ai/chat', {
    message: trimmedQuery,
    ...(sessionId ? { sessionId } : {}),
  });

  if (!response?.message?.content || !response.sessionId) {
    throw new Error('Invalid response received from AI server.');
  }

  return {
    message: mapBackendMessage(response.message),
    sessionId: response.sessionId,
  };
}

