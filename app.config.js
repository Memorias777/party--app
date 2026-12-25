// Toma app.json tal cual. Solo al publicar en GitHub Pages agrega la subcarpeta
// (/party--app), con la variable WEB_BASE_URL. A la app no le afecta.
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
