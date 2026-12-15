const proxy = { '/api': 'http://127.0.0.1:' + (process.env.PORT || 5000) }

export default {
  server: { host: '0.0.0.0', port: 5001, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 5002, strictPort: true, proxy },
}
