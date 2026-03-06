/**
 * API Service Layer
 *
 * Currently returns local JSON data. When your backend is ready,
 * update API_BASE_URL and uncomment the fetch-based implementation.
 *
 * Environment variable: NEXT_PUBLIC_API_URL
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

async function fetchFromApi<T>(endpoint: string): Promise<T> {
  if (!API_BASE_URL) {
    // Local JSON mode - import data files directly
    const jsonModule = await import(`@/data/${endpoint}.json`);
    return jsonModule.default as T;
  }

  // API mode - fetch from backend
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export const api = {
  getDashboard: () => fetchFromApi("dashboard"),
  getTransactions: () => fetchFromApi("transactions"),
  getActivities: () => fetchFromApi("activities"),
  getAreas: () => fetchFromApi("areas"),
  getNavigation: () => fetchFromApi("navigation"),
  getUser: () => fetchFromApi("user"),
};
