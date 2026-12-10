// Local Wi-Fi default. Change it here or on the Android sign-in screen when your computer IP changes.
export const nativeConfig = {
  apiUrl: 'http://192.168.1.7:8000',
  // Debug builds only. Set false and use HTTPS before producing a release APK.
  allowLocalHttp: false,
  // Change to true only after adding android/app/google-services.json and configuring the server.
  firebaseConfigured: true,
};
