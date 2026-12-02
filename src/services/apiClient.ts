import { auth } from './firebase';

// Change this URL according to where your backend is running.
const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1';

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

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...fetchOptions,
            headers: requestHeaders,
        });
    } catch {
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
