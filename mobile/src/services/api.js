import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY_URL = '@zarpod_server_url';
const STORAGE_KEY_TOKEN = '@zarpod_token';

let serverUrl = '';
let authToken = '';

export async function loadConfig() {
  serverUrl = (await AsyncStorage.getItem(STORAGE_KEY_URL)) || '';
  authToken = (await AsyncStorage.getItem(STORAGE_KEY_TOKEN)) || '';
}

export async function setServerUrl(url) {
  serverUrl = url.replace(/\/$/, '');
  await AsyncStorage.setItem(STORAGE_KEY_URL, serverUrl);
}

export function getServerUrl() {
  return serverUrl;
}

export async function setToken(token) {
  authToken = token;
  await AsyncStorage.setItem(STORAGE_KEY_TOKEN, token);
}

export function getToken() {
  return authToken;
}

export function isConfigured() {
  return serverUrl.length > 0 && authToken.length > 0;
}

async function request(method, path, body = null) {
  const url = `${serverUrl}${path}`;
  const headers = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const options = { method, headers };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (response.status === 401) {
    authToken = '';
    await AsyncStorage.removeItem(STORAGE_KEY_TOKEN);
    throw new Error('Sesion expirada');
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || `Error ${response.status}`);
  }

  return response.json();
}

export async function login(username, password) {
  const data = await request('POST', '/api/login', { username, password });
  await setToken(data.access_token);
  return data;
}

export async function getAgents() {
  return request('GET', '/api/agents');
}

export async function getAgent(agentId) {
  return request('GET', `/api/agents/${agentId}`);
}

export async function getStatsHistory(agentId, limit = 60) {
  return request('GET', `/api/agents/${agentId}/stats/history?limit=${limit}`);
}

export async function sendCommand(agentId, commandType, payload = {}) {
  return request('POST', `/api/agents/${agentId}/command`, {
    command_type: commandType,
    payload,
  });
}

export async function getCommandHistory(agentId, limit = 50) {
  return request('GET', `/api/agents/${agentId}/commands?limit=${limit}`);
}
