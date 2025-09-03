/**
 * @fileoverview Service for interacting with Google Maps APIs.
 * Provides methods for geocoding, directions, distance matrix, etc.
 */

const GoogleMapsService = {
  BASE_URL: 'https://maps.googleapis.com/maps/api',
  apiKey: null,

  /**
   * Initializes the service by setting the API key.
   */
  init() {
    this.apiKey = getConfig('API.MAPS.API_KEY');
    if (!this.apiKey) {
      Logger.log('GoogleMapsService: API Key is not configured.');
      return;
    }
    Logger.log('GoogleMapsService initialized successfully.');
  },

  /**
   * Geocodes an address string into geographic coordinates.
   * @param {string} address The address to geocode.
   * @returns {object|null} The geocoding result object or null on failure.
   * https://developers.google.com/maps/documentation/geocoding/overview
   */
  geocode(address) {
    if (!this.apiKey || !address) {
      return null;
    }

    const url = `${this.BASE_URL}/geocode/json?address=${encodeURIComponent(address)}&key=${this.apiKey}&language=pt-BR`;
    
    try {
      const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      const data = JSON.parse(response.getContentText());

      if (data.status === 'OK') {
        return data.results[0]; // Returns the first and most relevant result
      } else {
        Logger.log(`Geocoding failed for address '${address}'. Status: ${data.status}. Error: ${data.error_message || 'No error message'}`)
        return null;
      }
    } catch (e) {
      Logger.log(`Exception during geocoding for address '${address}': ${e.message}`);
      return null;
    }
  },

  /**
   * Calculates directions between an origin and a destination.
   * @param {string} origin The starting point.
   * @param {string} destination The ending point.
   * @param {Array<string>} [waypoints] Optional array of waypoints.
   * @returns {object|null} The directions result object or null on failure.
   * https://developers.google.com/maps/documentation/directions/overview
   */
  getDirections(origin, destination, waypoints = []) {
    if (!this.apiKey || !origin || !destination) {
      return null;
    }

    let url = `${this.BASE_URL}/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${this.apiKey}&language=pt-BR`;

    if (waypoints.length > 0) {
      const waypointsStr = waypoints.map(wp => `via:${encodeURIComponent(wp)}`).join('|');
      url += `&waypoints=${waypointsStr}`;
    }

    try {
      const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      const data = JSON.parse(response.getContentText());

      if (data.status === 'OK') {
        return data.routes[0]; // Returns the primary route
      } else {
        Logger.log(`Directions request failed. Status: ${data.status}. Error: ${data.error_message || 'No error message'}`);
        return null;
      }
    } catch (e) {
      Logger.log(`Exception during directions request: ${e.message}`);
      return null;
    }
  },

  /**
   * Otimiza uma rota com múltiplos pontos de parada usando a Routes API.
   * @param {string} origin O endereço de partida.
   * @param {string} destination O endereço de destino.
   * @param {string[]} waypoints Uma lista de endereços para os pontos de parada intermediários.
   * @returns {object} O resultado da API de otimização de rotas.
   */
  optimizeRoute(origin, destination, waypoints) {
    if (!this.apiKey) {
      Logger.log('Routes API: API Key is not configured.');
      return null;
    }

    const url = 'https://routes.googleapis.com/directions/v2:computeRoutes';

    const payload = {
      origin: { address: origin },
      destination: { address: destination },
      intermediates: waypoints.map(wp => ({ address: wp })),
      travelMode: 'DRIVE',
      routeModifiers: {
        optimizeWaypointOrder: true
      },
      languageCode: 'pt-BR',
      units: 'METRIC'
    };

    const options = {
      method: 'post',
      contentType: 'application/json',
      headers: {
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'routes.optimizedIntermediateWaypointIndex,routes.distanceMeters,routes.duration,routes.polyline'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    try {
      const response = UrlFetchApp.fetch(url, options);
      const responseCode = response.getResponseCode();
      const responseBody = response.getContentText();

      if (responseCode !== 200) {
        Logger.log(`Erro na API Routes: ${responseBody}`);
        throw new Error(`Erro ao otimizar rota: ${responseBody}`);
      }

      return JSON.parse(responseBody);
    } catch (e) {
      Logger.log(`Exception during optimizeRoute request: ${e.message}`);
      throw e;
    }
  },

  /**
   * Obtém sugestões de autocomplete de endereço da Places API.
   * @param {string} input O texto de entrada do usuário.
   * @param {string} sessionToken Um token de sessão para agrupar as chamadas de autocomplete.
   * @returns {object} O resultado da API de Autocomplete.
   */
  getPlaceAutocomplete(input, sessionToken) {
    const apiKey = this.apiKey;
    if (!apiKey) {
      return { error: 'API key não configurada.' };
    }

    // Restringir ao Brasil e focar na região de Brasília para maior relevância
    const url = `${this.BASE_URL}/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}&sessiontoken=${sessionToken}&language=pt-BR&components=country:BR&location=-15.7801,-47.9292&radius=50000`;
    
    try {
      const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      const data = JSON.parse(response.getContentText());

      if (data.status === 'OK') {
        return data;
      } else {
        Logger.log(`Place Autocomplete failed. Status: ${data.status}. Error: ${data.error_message || 'No error message'}`)
        return { error: data.status, message: data.error_message };
      }
    } catch (e) {
      Logger.log(`Exception during Place Autocomplete request: ${e.message}`);
      return { error: 'Exception', message: e.message };
    }
  }
};

/**
 * Backend wrapper to optimize a route callable from the client via google.script.run.
 * Validates inputs, initializes the GoogleMapsService, and returns a simplified result.
 * @param {string} origin
 * @param {string} destination
 * @param {string[]} waypoints
 * @returns {{success:boolean, route?: object, message?: string}}
 */
function optimizeRouteBackend(origin, destination, waypoints) {
  try {
    if (!origin || !destination) {
      return { success: false, message: 'Origem e destino são obrigatórios.' };
    }
    if (!Array.isArray(waypoints)) waypoints = [];

    GoogleMapsService.init();
    var result = GoogleMapsService.optimizeRoute(origin, destination, waypoints);
    if (!result) {
      return { success: false, message: 'Falha ao otimizar a rota. Verifique a configuração da API.' };
    }
    return { success: true, route: result };
  } catch (e) {
    return { success: false, message: e && e.message ? e.message : String(e) };
  }
}

/**
 * Backend wrapper to get Places Autocomplete suggestions callable from client.
 * @param {string} input
 * @param {string} sessionToken
 * @returns {{success:boolean, predictions?: Array<object>, message?: string}}
 */
function getPlaceAutocompleteBackend(input, sessionToken) {
  try {
    if (!input || String(input).trim().length < 2) {
      return { success: true, predictions: [] };
    }
    GoogleMapsService.init();
    var data = GoogleMapsService.getPlaceAutocomplete(String(input), sessionToken || String(new Date().getTime()));
    if (data && !data.error && data.predictions) {
      return { success: true, predictions: data.predictions };
    }
    return { success: false, message: (data && data.message) || 'Falha no Autocomplete' };
  } catch (e) {
    return { success: false, message: e && e.message ? e.message : String(e) };
  }
}
