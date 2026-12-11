/**
 * Client-side Authentication & Per-Account Save Sync Helper for Kota Eldoria.
 * Communicates with /api/auth/register, /api/auth/login, /api/auth/logout,
 * /api/auth/me, and PUT /api/profile while maintaining per-username local backups.
 */

const TOKEN_STORAGE_KEY = 'kota_eldoria_auth_token_v1';

function backupKeyFor(username) {
  return `kota_eldoria_account_save_${String(username || '').toLowerCase()}`;
}

export class AuthClient {
  constructor() {
    this.token = null;
    this.user = null;
    try {
      this.token = window.localStorage.getItem(TOKEN_STORAGE_KEY) || null;
    } catch {
      this.token = null;
    }
  }

  getToken() {
    return this.token || null;
  }

  getUser() {
    return this.user || null;
  }

  isAdmin() {
    return this.user?.role === 'admin';
  }

  getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    return headers;
  }

  setSession(user, token) {
    this.user = user || null;
    if (token !== undefined) {
      this.token = token || null;
      try {
        if (this.token) window.localStorage.setItem(TOKEN_STORAGE_KEY, this.token);
        else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }

  clearSession() {
    this.setSession(null, null);
  }

  readLocalBackup(username) {
    if (!username) return null;
    try {
      const raw = window.localStorage.getItem(backupKeyFor(username));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  writeLocalBackup(username, saveData) {
    if (!username || !saveData) return;
    try {
      window.localStorage.setItem(backupKeyFor(username), JSON.stringify(saveData));
    } catch {
      // ignore
    }
  }

  mergeServerAndLocalSave(user) {
    if (!user) return null;
    if (user.save) {
      this.writeLocalBackup(user.username, user.save);
      return user;
    }
    const localBackup = this.readLocalBackup(user.username);
    return { ...user, save: localBackup || null };
  }

  async checkSession() {
    try {
      const res = await fetch('./api/auth/me', {
        method: 'GET',
        headers: this.token ? { Authorization: `Bearer ${this.token}` } : {},
        credentials: 'same-origin',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.user) {
        this.user = this.mergeServerAndLocalSave(data.user);
        return this.user;
      }
      this.clearSession();
      return null;
    } catch {
      return null;
    }
  }

  async register({ username, password, nickname, color }) {
    const res = await fetch('./api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password, nickname, color }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok || !data.user) {
      throw new Error(data?.error || 'Gagal membuat akun baru.');
    }
    this.setSession(this.mergeServerAndLocalSave(data.user), data.token);
    return this.user;
  }

  async login({ username, password }) {
    const res = await fetch('./api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok || !data.user) {
      throw new Error(data?.error || 'Username atau password salah.');
    }
    this.setSession(this.mergeServerAndLocalSave(data.user), data.token);
    return this.user;
  }

  async logout() {
    try {
      await fetch('./api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // ignore network hiccup on logout
    }
    this.clearSession();
  }

  async saveProfile({ nickname, color, save }) {
    if (!this.user) return false;
    this.writeLocalBackup(this.user.username, save);
    try {
      const res = await fetch('./api/profile', {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({ nickname, color, save }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.user) {
        this.user = data.user;
      }
      return true;
    } catch {
      return false;
    }
  }
}
