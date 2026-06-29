/**
 * Centralized API Client
 * Handles all HTTP requests to the backend
 */

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:3000/api';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

class ApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Make HTTP request with error handling
   * @param {string} endpoint - API endpoint path
   * @param {object} options - Fetch options (method, body, headers, etc.)
   * @returns {Promise} Response data
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const fetchOptions = {
      method: options.method || 'GET',
      headers,
      ...options
    };

    if (options.body && typeof options.body === 'object') {
      fetchOptions.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, fetchOptions);

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = { error: response.statusText };
        }

        throw new ApiError(
          errorData.error || `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      if (response.status === 204) {
        return null;
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }

      if (contentType && contentType.includes('text/csv')) {
        return await response.text();
      }

      return await response.text();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      throw new ApiError(
        error.message || 'Network error',
        0,
        { error: error.message }
      );
    }
  }

  /**
   * GET request
   */
  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  /**
   * PUT request
   */
  put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }

  /**
   * DELETE request
   */
  delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  /**
   * Health check
   */
  async health() {
    return this.get('/health');
  }

  async login(credential) {
    return this.post('/auth/login', {
      password: credential,
      passcode: credential
    });
  }

  async getUserStats(userId) {
    const response = await this.get(`/users/${encodeURIComponent(userId)}/stats`);
    return response.data || response;
  }

  /**
   * Log case
   */
  async createCase(caseData) {
    const payload = {
      predictedDisease: caseData.predictedDisease || caseData.disease,
      severity: caseData.severity,
      userLocation: caseData.userLocation || {
        latitude: caseData.latitude ?? caseData.lat,
        longitude: caseData.longitude ?? caseData.lng
      },
      source: caseData.source || 'mobile-app',
      notes: caseData.notes || ''
    };

    return this.post('/cases', payload);
  }

  async getSymptoms(query = '') {
    const endpoint = query ? `/symptoms?q=${encodeURIComponent(query)}` : '/symptoms';
    const response = await this.get(endpoint);
    return Array.isArray(response) ? response : response.data || [];
  }

  async getModel() {
    const response = await this.get('/model/metadata');
    return response.data || response;
  }

  async getModelParameters() {
    const response = await this.get('/model/parameters');
    return response.data || response;
  }

  async trainModel(datasetName = 'Training.csv') {
    return this.post('/model/train', { datasetName });
  }

  async getThresholds() {
    const response = await this.get('/config/thresholds');
    return response.data || response;
  }

  async updateThresholds(config) {
    const response = await this.post('/config/thresholds', config);
    return response.data || response;
  }

  async getHotspots() {
    const response = await this.get('/cases/hotspots');
    return response.data || [];
  }

  async syncOfflineCases(cases) {
    return this.post('/cases/sync', { cases });
  }

  async isOnline() {
    try {
      await this.get('/health');
      return true;
    } catch {
      return false;
    }
  }

  async predictDisease(predictionData) {
    const payload = {
      symptoms: predictionData.symptoms || [],
      severity: predictionData.severity || 'Low',
      userLocation: predictionData.userLocation || (
        Number.isFinite(predictionData.lat) && Number.isFinite(predictionData.lng)
          ? { latitude: predictionData.lat, longitude: predictionData.lng }
          : null
      ),
      source: predictionData.source || 'web-dashboard',
      notes: predictionData.notes || ''
    };

    return this.post('/predict', payload);
  }

  /**
   * Get cases with filtering
   */
  async getCases(filters = {}) {
    const params = new URLSearchParams();

    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);
    if (filters.disease) params.append('disease', filters.disease);
    if (filters.region) params.append('region', filters.region);
    if (filters.severity) params.append('severity', filters.severity);
    if (filters.source) params.append('source', filters.source);
    if (filters.patient) params.append('patient', filters.patient);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

    const queryString = params.toString();
    const endpoint = queryString ? `/cases?${queryString}` : '/cases';

    const response = await this.get(endpoint);
    const pagination = response.pagination || {};

    return {
      ...response,
      data: response.data || [],
      pagination: {
        ...pagination,
        currentPage: pagination.currentPage ?? pagination.page ?? 1,
        pages: pagination.pages ?? pagination.totalPages ?? 1,
        total: pagination.total ?? 0,
        limit: pagination.limit ?? filters.limit ?? 20
      }
    };
  }

  /**
   * Export cases as CSV
   */
  async exportCsv(filters = {}) {
    const params = new URLSearchParams();
    if (filters.disease) params.append('disease', filters.disease);
    if (filters.region) params.append('region', filters.region);
    if (filters.severity) params.append('severity', filters.severity);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);

    const queryString = params.toString();
    const endpoint = queryString ? `/export/csv?${queryString}` : '/export/csv';

    return await this.get(endpoint, {
      headers: {
        'Accept': 'text/csv'
      }
    });
  }

  /**
   * Get single case
   */
  async getCaseById(id) {
    return this.get(`/cases/${id}`);
  }

  /**
   * Delete case
   */
  async deleteCase(id) {
    return this.delete(`/cases/${id}`);
  }

  /**
   * Get outbreak alerts
   */
  async getAlerts(level = null) {
    const endpoint = level ? `/alerts?level=${level}` : '/alerts';
    return this.get(endpoint);
  }

  /**
   * Get regional statistics
   */
  async getRegions() {
    const response = await this.get('/regions');
    return Array.isArray(response) ? response : response.data || [];
  }

  async getFacilities() {
    const response = await this.get('/facilities');
    return Array.isArray(response) ? response : response.data || [];
  }

  async getNearbyFacilities(lat, lng, limit = null) {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng)
    });

    if (limit) {
      params.append('limit', String(limit));
    }

    const response = await this.get(`/facilities/nearby?${params.toString()}`);
    return {
      ...response,
      data: response.data || []
    };
  }

  /**
   * Get disease statistics
   */
  async getDiseases(filters = {}) {
    const params = new URLSearchParams();

    if (filters.disease) params.append('disease', filters.disease);
    if (filters.region) params.append('region', filters.region);
    if (filters.patient) params.append('patient', filters.patient);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);

    const queryString = params.toString();
    const endpoint = queryString ? `/diseases?${queryString}` : '/diseases';
    const response = await this.get(endpoint);
    return Array.isArray(response) ? response : response.data || [];
  }

  /**
   * Get trend data
   */
  async getTrends() {
    return this.get('/trends');
  }

  /**
   * Export cases as CSV
   */
  async exportCsv(filters = {}) {
    const params = new URLSearchParams();

    if (filters.disease) params.append('disease', filters.disease);
    if (filters.region) params.append('region', filters.region);
    if (filters.severity) params.append('severity', filters.severity);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.includeDeleted) params.append('includeDeleted', 'true');

    const queryString = params.toString();
    const endpoint = queryString ? `/export/csv?${queryString}` : '/export/csv';

    return this.get(endpoint);
  }
}

const apiClient = new ApiClient();

export default apiClient;
