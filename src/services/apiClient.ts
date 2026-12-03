import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { auth } from './firebase';

// Resolve localhost/127.0.0.1 to the dev machine's LAN IP automatically on physical devices & emulators.
function resolveApiBaseUrl(): string {
    const rawUrl =
        process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:5001/api/v1';

    if (Platform.OS === 'web' || !__DEV__) {
        return rawUrl;
    }

    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawUrl);
    if (!isLocalhost) {
        return rawUrl;
    }

    const hostUri =
        Constants.expoConfig?.hostUri ||
        (Constants.manifest2 as { extra?: { expoGo?: { debuggerHost?: string } } } | null)?.extra
            ?.expoGo?.debuggerHost;

    const devHost = hostUri?.split(':')[0];

    if (devHost && devHost !== 'localhost' && devHost !== '127.0.0.1') {
        return rawUrl.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)/i, `$1${devHost}`);
    }

    // Android emulator fallback when hostUri is unavailable
    if (Platform.OS === 'android') {
        return rawUrl.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)/i, '$110.0.2.2');
    }

    return rawUrl;
}

const API_BASE_URL = resolveApiBaseUrl();

interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

interface ApiErrorResponse {
    success?: boolean;
    message?: string;
    errors?: unknown;
}

interface RequestOptions extends RequestInit {
    authenticated?: boolean;
}

/**
 * Common API request handler.
 * Automatically attaches the Firebase ID token when required.
 */
async function request<T>(
    endpoint: string,
    options: RequestOptions = {}
): Promise<T> {
    const {
        authenticated = true,
        headers,
        ...fetchOptions
    } = options;

    const requestHeaders = new Headers(headers);

    // Set JSON content type for requests with a body.
    if (fetchOptions.body && !requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json');
    }

    // Attach Firebase ID token to protected requests.
    if (authenticated) {
        const currentUser = auth.currentUser;

        if (!currentUser) {
            throw new Error('You are not authenticated. Please log in again.');
        }

        const token = await currentUser.getIdToken();

        requestHeaders.set('Authorization', `Bearer ${token}`);
    }

    let response: Response;

    const fullUrl = `${API_BASE_URL}${endpoint}`;

    try {
        response = await fetch(fullUrl, {
            ...fetchOptions,
            headers: requestHeaders,
        });
    } catch (err) {
        if (__DEV__) {
            console.warn(`[API Network Error] ${fetchOptions.method || 'GET'} ${fullUrl}`, err);
        }
        throw new Error(
            'Unable to connect to the server. Please check your internet connection.'
        );
    }

    const responseText = await response.text();

    if (!responseText) {
        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}.`);
        }
        return undefined as T;
    }

    let result: ApiResponse<T> | ApiErrorResponse;

    try {
        result = JSON.parse(responseText);
    } catch {
        throw new Error(
            `Server returned an invalid response (${response.status}).`
        );
    }

    if (!response.ok) {
        const errorResult = result as ApiErrorResponse;

        throw new Error(
            errorResult.message ||
            `Request failed with status ${response.status}.`
        );
    }

    const successResult = result as ApiResponse<T>;

    return successResult.data;
}

/**
 * GET request
 */
export function apiGet<T>(
    endpoint: string,
    authenticated = true
): Promise<T> {
    return request<T>(endpoint, {
        method: 'GET',
        authenticated,
    });
}

/**
 * POST request
 */
export function apiPost<T, B = unknown>(
    endpoint: string,
    body: B,
    authenticated = true
): Promise<T> {
    return request<T>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
        authenticated,
    });
}

/**
 * PUT request
 */
export function apiPut<T, B = unknown>(
    endpoint: string,
    body: B,
    authenticated = true
): Promise<T> {
    return request<T>(endpoint, {
        method: 'PUT',
        body: JSON.stringify(body),
        authenticated,
    });
}

/**
 * PATCH request
 */
export function apiPatch<T, B = unknown>(
    endpoint: string,
    body: B,
    authenticated = true
): Promise<T> {
    return request<T>(endpoint, {
        method: 'PATCH',
        body: JSON.stringify(body),
        authenticated,
    });
}

/**
 * DELETE request
 */
export function apiDelete<T>(
    endpoint: string,
    authenticated = true
): Promise<T> {
    return request<T>(endpoint, {
        method: 'DELETE',
        authenticated,
    });
}
