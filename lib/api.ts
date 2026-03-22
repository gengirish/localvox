const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://intelliforge-localvox-api.fly.dev";

async function fetchAPI(path: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `API error: ${res.status}`);
  }
  return res.json();
}

export async function getStats() {
  return fetchAPI("/api/stats");
}

export async function getBusinesses() {
  return fetchAPI("/api/businesses");
}

export async function getBusiness(id: number) {
  return fetchAPI(`/api/businesses/${id}`);
}

export async function createBusiness(data: {
  name: string;
  type: string;
  description?: string;
  address?: string;
  phone?: string;
  hours?: string;
  faqs?: Array<{ q: string; a: string }>;
}) {
  return fetchAPI("/api/businesses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateBusiness(id: number, data: Record<string, unknown>) {
  return fetchAPI(`/api/businesses/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function chat(business_id: number, session_id: string | null, message: string) {
  return fetchAPI("/api/chat", {
    method: "POST",
    body: JSON.stringify({ business_id, session_id, message }),
  });
}

export async function getConversations(business_id: number) {
  return fetchAPI(`/api/businesses/${business_id}/conversations`);
}
