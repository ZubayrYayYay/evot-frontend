// DEVELOPMENT BACKEND URL: change this address, then restart `npm start`.
// Use the backend origin only, without /api (example: http://192.168.1.10:8000).
const backendUrl = 'http://localhost:8000';
// const backendUrl = 'https://evot-api.zubayryayyay.com/';

// Keep API and CSRF requests together so Laravel browser sessions keep working.
const backendProxy = {
  target: backendUrl,
  secure: false,
  changeOrigin: false,
};

module.exports = {
  '/api/**': { ...backendProxy },
  '/sanctum/**': { ...backendProxy },
};
