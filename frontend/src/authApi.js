const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? "/api/v1";

export async function request(path, { token, ...options } = {}) {
  const headers = {
    "content-type": "application/json",
    ...(options.headers ?? {})
  };

  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return null;
  }

  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.message ?? "API 요청에 실패했습니다.");
  }

  return body;
}

export function login({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export function getMe(accessToken) {
  return request("/auth/me", {
    method: "GET",
    token: accessToken
  });
}

export function logout(refreshToken) {
  return request("/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken })
  });
}
