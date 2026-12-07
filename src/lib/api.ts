// Talks to the NestJS server in the split-app-backend repository.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * EXPO_PUBLIC_API_URL if set. Otherwise port 3000 on the computer that serves
 * the app, which also works from a phone on the same network.
 */
function defaultUrl(): string {
  const host =
    Platform.OS === 'web'
      ? globalThis.location?.hostname
      : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:3000`;
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL || defaultUrl();

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached. */
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  { token, body }: { token?: string | null; body?: unknown } = {}
): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 10000);
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      method,
      signal: abort.signal,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, `Can't reach the server at ${API_URL}. Check that it is running.`);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join('\n') : data?.message;
    throw new ApiError(
      response.status,
      response.status === 429
        ? 'Too many attempts. Wait a minute and try again.'
        : (message ?? `The server answered ${response.status}`)
    );
  }
  return data as T;
}
