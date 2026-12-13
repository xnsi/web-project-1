const proxy = { '/api': 'http://127.0.0.1:' + (process.env.PORT || 4000) }

export default {
  server: { host: '0.0.0.0', port: 4001, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 4002, strictPort: true, proxy },
}
